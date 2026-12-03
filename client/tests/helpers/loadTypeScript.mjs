import { readFile } from 'node:fs/promises'
import { transformWithOxc } from 'vite'

const modules = new Map()

/** Load application modules for Node tests using Vite's existing TS/JSX transformer. */
export async function loadTypeScript(path) {
  return import(await moduleUrl(path.href))
}

async function moduleUrl(path) {
  if (modules.has(path)) return modules.get(path)
  const loading = (async () => {
    const { code } = await transformWithOxc(
      await readFile(new URL(path), 'utf8'),
      path,
    )
    let output = code
    for (const match of code.matchAll(/from "([^"\n]+)"/g)) {
      const name = match[1]
      let url
      if (name.startsWith('.')) {
        let dependency = new URL(`${name}.ts`, path)
        try {
          await readFile(dependency)
        } catch (error) {
          if (error.code !== 'ENOENT') throw error
          dependency = new URL(`${name}.tsx`, path)
        }
        url = await moduleUrl(dependency.href)
      } else {
        url = import.meta.resolve(name)
      }
      output = output.replace(match[0], `from "${url}"`)
    }
    return `data:text/javascript;base64,${Buffer.from(output).toString('base64')}`
  })()
  modules.set(path, loading)
  return loading
}
