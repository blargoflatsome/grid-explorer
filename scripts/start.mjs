// Starts the built app on this laptop only and opens it in the browser.
// Run through `npm start`, which builds first.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const host = '127.0.0.1'
const port = process.env.PORT ?? '3210'
const url = `http://${host}:${port}`
const entry = '.output/server/index.mjs'

if (!existsSync(entry)) {
  console.error('No build found. Run `npm start` (it builds first) or `npm run build`.')
  process.exit(1)
}

const server = spawn(process.execPath, [entry], {
  stdio: 'inherit',
  env: { ...process.env, HOST: host, PORT: port, NITRO_HOST: host, NITRO_PORT: port },
})

const [command, args] =
  process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]]

setTimeout(() => {
  console.log(`Grid Explorer is running at ${url} (Ctrl+C to stop)`)
  spawn(command, args, { stdio: 'ignore', detached: true }).unref()
}, 1000)

server.on('exit', (code) => process.exit(code ?? 0))
