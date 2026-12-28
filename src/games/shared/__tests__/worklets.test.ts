import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import * as ts from 'typescript'

// A helper called on the UI thread needs 'worklet'. The web and Jest run it anyway; iOS and Android crash. So this reads the
// code: every function of the games' own that a derived value, a gesture or another worklet calls.
const GAMES = join(__dirname, '../..')
const HOOKS = ['useDerivedValue', 'useAnimatedStyle', 'useAnimatedProps', 'useAnimatedReaction', 'useFrameCallback']
const GESTURES = ['onBegin', 'onStart', 'onUpdate', 'onEnd', 'onFinalize', 'onChange']

const files = readdirSync(GAMES, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'))
const sources = files.map((file) => ts.createSourceFile(file, readFileSync(join(GAMES, file), 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS))

type Fn = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression
const isFn = (node: ts.Node | undefined): node is Fn => !!node && (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node))
const marked = ({ body }: Fn) => {
  const first = body && ts.isBlock(body) ? body.statements[0] : undefined
  return !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'worklet'
}
const walk = (node: ts.Node, visit: (node: ts.Node) => void) => {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

// A file's own top level functions, by name: whether each is marked
function functionsOf(source: ts.SourceFile): Map<string, boolean> {
  const functions = new Map<string, boolean>()
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) functions.set(statement.name.text, marked(statement))
    if (ts.isVariableStatement(statement)) for (const { name, initializer } of statement.declarationList.declarations) if (ts.isIdentifier(name) && isFn(initializer)) functions.set(name.text, marked(initializer))
  }
  return functions
}

function unmarkedCalls(sources: ts.SourceFile[]): string[] {
  const own = new Map(sources.map((source) => [source.fileName.replace(/\.tsx?$/, ''), functionsOf(source)]))
  const missing: string[] = []
  for (const source of sources) {
    // Everything this file can call by name: its own, and what it imports from the games' other files
    const known = new Map(functionsOf(source))
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || !statement.moduleSpecifier.text.startsWith('.')) continue
      const from = own.get(join(dirname(source.fileName), statement.moduleSpecifier.text))
      const names = statement.importClause?.namedBindings
      if (from && names && ts.isNamedImports(names)) for (const { name, propertyName } of names.elements) if (from.has((propertyName ?? name).text)) known.set(name.text, from.get((propertyName ?? name).text)!)
    }
    walk(source, (node) => {
      let body: Fn | undefined
      if (isFn(node) && marked(node)) body = node
      else if (ts.isCallExpression(node)) {
        const { expression, arguments: args } = node
        const onUi = ts.isIdentifier(expression) ? HOOKS.includes(expression.text) : ts.isPropertyAccessExpression(expression) && GESTURES.includes(expression.name.text)
        if (onUi && isFn(args[0])) body = args[0]
      }
      if (!body) return
      // Written inside a worklet, a helper is part of it
      const local = new Set<string>()
      walk(body, (inner) => {
        if ((ts.isVariableDeclaration(inner) || ts.isParameter(inner)) && ts.isIdentifier(inner.name)) local.add(inner.name.text)
      })
      walk(body, (inner) => {
        if (ts.isCallExpression(inner) && ts.isIdentifier(inner.expression) && !local.has(inner.expression.text) && known.get(inner.expression.text) === false) missing.push(`${source.fileName}: ${inner.expression.text}`)
      })
    })
  }
  return [...new Set(missing)]
}

it("marks every helper that runs on the UI thread as a 'worklet'", () => {
  expect(unmarkedCalls(sources)).toEqual([])
})

it('notices one that is not, here or imported', () => {
  const file = (name: string, code: string) => ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true)
  const sources = [file('a.ts', 'export const far = (x: number) => x * 2'), file('b.ts', "import { far } from './a'\nconst near = () => 1\nconst at = useDerivedValue(() => far(near()))")]
  expect(unmarkedCalls(sources)).toEqual(['b.ts: far', 'b.ts: near'])
})
