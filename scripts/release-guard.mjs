import { execFileSync } from 'node:child_process'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

const expectedBranch = process.env.VARA_PRODUCTION_BRANCH || 'altv3'
const branch = git('branch', '--show-current')
const dirty = git('status', '--porcelain')

if (branch !== expectedBranch) {
  console.error(`Release bloqueado: producción solo se publica desde ${expectedBranch}; checkout actual: ${branch || '(detached)'}.`)
  process.exit(1)
}

if (dirty) {
  console.error('Release bloqueado: el checkout tiene cambios sin commit. Commitíalos y verificá el diff antes de publicar.')
  console.error(dirty)
  process.exit(1)
}

console.log(`Release habilitado: ${branch} en ${git('rev-parse', '--short', 'HEAD')}.`)
