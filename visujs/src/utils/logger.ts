import colors from 'picocolors'

export const logger = {
  info(msg: string): void {
    console.log(colors.cyan(msg))
  },
  success(msg: string): void {
    console.log(colors.green(msg))
  },
  warn(msg: string): void {
    console.warn(colors.yellow(msg))
  },
  error(msg: string): void {
    console.error(colors.red(msg))
  },
}
