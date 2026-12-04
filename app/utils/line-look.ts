import type { LineStyle } from '#shared/schemas/library'

/** How a line style is stroked in SVG: its color, width and dash pattern. */
export function strokeLook(style: LineStyle | undefined) {
  const width = style?.width ?? 3
  const dash =
    style?.pattern === 'dashed'
      ? `${width * 3} ${width * 2}`
      : style?.pattern === 'dotted'
        ? `0.1 ${width * 2}`
        : undefined
  return { color: style?.color ?? '#78716c', width, dash }
}
