import type { Config, Data, Slot } from '@measured/puck'
import { z } from 'zod'

type Space = number
type WidthMode = 'auto' | 'full' | 'fixed' | 'fit-content'
type HeightMode = 'auto' | 'full' | 'fixed' | 'fit-content'
type Align = 'start' | 'center' | 'end' | 'stretch'
type Justify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
type Direction = 'horizontal' | 'vertical'
type WrapMode = 'nowrap' | 'wrap'
type OverflowMode = 'visible' | 'hidden' | 'auto'
type JustifySelf = 'auto' | 'start' | 'center' | 'end' | 'stretch'

type BoxProps = {
  widthMode: WidthMode
  widthPx: number
  minWidthPx: number
  maxWidthPx: number
  heightMode: HeightMode
  heightPx: number
  minHeightPx: number
  maxHeightPx: number
  padding: Space
  paddingX: Space | -1
  paddingY: Space | -1
  margin: Space
  marginX: Space | -1
  marginY: Space | -1
  marginAuto: 'none' | 'top' | 'right' | 'bottom' | 'left' | 'x' | 'y' | 'all'
  alignSelf: Align
  justifySelf: JustifySelf
  grow: 0 | 1
  shrink: 0 | 1
  overflow: OverflowMode
  bgColor: string
  textColor: string
  borderColor: string
}

type SurfaceTone = 'canvas' | 'subtle' | 'elevated' | 'inset' | 'inverse'
type ShadowTone = 'none' | 'sm' | 'md' | 'lg'
type TextRole = 'title' | 'lead' | 'body' | 'caption' | 'muted'
type TextTone = 'default' | 'muted' | 'subtle' | 'inverse' | 'accent'
type TextSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold'
type ButtonTone = 'primary' | 'secondary' | 'danger' | 'success' | 'outline' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

type Showcase6Components = {
  PageBlock: BoxProps & {
    id?: string
    maxContentWidthPx: number
    centerContent: boolean
    gap: Space
    background: SurfaceTone
    content: Slot
  }
  StackBlock: BoxProps & {
    id?: string
    direction: Direction
    wrap: WrapMode
    gap: Space
    alignItems: Align
    justifyContent: Justify
    showFooter: boolean
    content: Slot
    footer: Slot
  }
  GridBlock: BoxProps & {
    id?: string
    mode: 'fixed' | 'auto-fit'
    columns: number
    minColumnWidthPx: number
    gap: Space
    alignItems: Align
    justifyItems: Align
    content: Slot
  }
  CardBlock: BoxProps & {
    id?: string
    title: string
    subtitle: string
    border: boolean
    shadow: ShadowTone
    radius: number
    background: SurfaceTone
    contentGap: Space
    layout: 'flow' | 'space-between'
    showFooter: boolean
    content: Slot
    footer: Slot
  }
  TextBlock: BoxProps & {
    id?: string
    text: string
    role: TextRole
    align: 'left' | 'center' | 'right'
    maxLines: number
    size: TextSize
    weight: TextWeight
    tone: TextTone
  }
  ButtonBlock: BoxProps & {
    id?: string
    label: string
    tone: ButtonTone
    size: ButtonSize
    fullWidth: boolean
  }
  BadgeBlock: BoxProps & {
    id?: string
    text: string
    tone: 'default' | 'secondary' | 'danger' | 'outline' | 'success'
  }
  DividerBlock: BoxProps & {
    id?: string
    orientation: 'horizontal' | 'vertical'
    label: string
  }
  ImageBlock: BoxProps & {
    id?: string
    src: string
    alt: string
    fit: 'cover' | 'contain'
    aspectRatio: 'auto' | '1:1' | '4:3' | '16:9' | '3:2'
    radius: number
  }
}

export type Showcase6Data = Data<Showcase6Components>
type Showcase6Node = Showcase6Data['content'][number]
type ContainerNode = Extract<Showcase6Node, { props: { content: Showcase6Node[] } }>

const spaceValues = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48] as const
const axisSpaceValues = [-1, ...spaceValues] as const
const radiusValues = [0, 4, 8, 12, 16, 20, 24] as const
const widthModeValues = ['auto', 'full', 'fixed', 'fit-content'] as const
const heightModeValues = ['auto', 'full', 'fixed', 'fit-content'] as const
const alignValues = ['start', 'center', 'end', 'stretch'] as const
const justifyValues = ['start', 'center', 'end', 'between', 'around', 'evenly'] as const
const directionValues = ['horizontal', 'vertical'] as const
const wrapValues = ['nowrap', 'wrap'] as const
const overflowValues = ['visible', 'hidden', 'auto'] as const
const justifySelfValues = ['auto', 'start', 'center', 'end', 'stretch'] as const
const marginAutoValues = ['none', 'top', 'right', 'bottom', 'left', 'x', 'y', 'all'] as const

const optionSet = <T extends string | number | boolean>(values: readonly T[]) =>
  values.map((value) => ({ label: String(value), value }))

const axisOptionSet = (values: readonly number[]) =>
  values.map((value) => ({
    label: value === -1 ? 'inherit' : String(value),
    value,
  }))

const SLOT_ALLOW: Array<keyof Showcase6Components> = [
  'PageBlock',
  'StackBlock',
  'GridBlock',
  'CardBlock',
  'TextBlock',
  'ButtonBlock',
  'BadgeBlock',
  'DividerBlock',
  'ImageBlock',
]

const alignToCss = (align: Align): 'flex-start' | 'center' | 'flex-end' | 'stretch' => {
  if (align === 'start') return 'flex-start'
  if (align === 'end') return 'flex-end'
  if (align === 'stretch') return 'stretch'
  return 'center'
}

const alignToGridCss = (align: Align): 'start' | 'center' | 'end' | 'stretch' => {
  if (align === 'start') return 'start'
  if (align === 'end') return 'end'
  if (align === 'stretch') return 'stretch'
  return 'center'
}

const justifyToCss = (
  justify: Justify,
): 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly' => {
  if (justify === 'start') return 'flex-start'
  if (justify === 'end') return 'flex-end'
  if (justify === 'between') return 'space-between'
  if (justify === 'around') return 'space-around'
  if (justify === 'evenly') return 'space-evenly'
  return 'center'
}

const justifySelfToCss = (value: JustifySelf): 'auto' | 'start' | 'center' | 'end' | 'stretch' => {
  if (value === 'auto') return 'auto'
  if (value === 'start') return 'start'
  if (value === 'end') return 'end'
  if (value === 'stretch') return 'stretch'
  return 'center'
}

const textSizeToCss: Record<TextSize, string> = {
  xs: '0.75rem',
  sm: '0.875rem',
  md: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
}

const textWeightToCss: Record<TextWeight, number> = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
}

const boxToStyle = (box: BoxProps): React.CSSProperties => {
  const style: React.CSSProperties = {
    padding: `${box.padding}px`,
    margin: `${box.margin}px`,
    alignSelf: alignToCss(box.alignSelf),
    justifySelf: justifySelfToCss(box.justifySelf),
    flexGrow: box.grow,
    flexShrink: box.shrink,
    overflow: box.overflow,
    minWidth: 0,
  }

  if (box.paddingX >= 0) {
    style.paddingLeft = `${box.paddingX}px`
    style.paddingRight = `${box.paddingX}px`
  }
  if (box.paddingY >= 0) {
    style.paddingTop = `${box.paddingY}px`
    style.paddingBottom = `${box.paddingY}px`
  }
  if (box.marginX >= 0) {
    style.marginLeft = `${box.marginX}px`
    style.marginRight = `${box.marginX}px`
  }
  if (box.marginY >= 0) {
    style.marginTop = `${box.marginY}px`
    style.marginBottom = `${box.marginY}px`
  }

  if (box.widthMode === 'full') {
    style.width = '100%'
  } else if (box.widthMode === 'fixed' && box.widthPx > 0) {
    style.width = `${box.widthPx}px`
  } else if (box.widthMode === 'fit-content') {
    style.width = 'fit-content'
  }

  if (box.heightMode === 'full') {
    style.height = '100%'
  } else if (box.heightMode === 'fixed' && box.heightPx > 0) {
    style.height = `${box.heightPx}px`
  } else if (box.heightMode === 'fit-content') {
    style.height = 'fit-content'
  }

  if (box.minWidthPx > 0) style.minWidth = `${box.minWidthPx}px`
  if (box.maxWidthPx > 0) style.maxWidth = `${box.maxWidthPx}px`
  if (box.minHeightPx > 0) style.minHeight = `${box.minHeightPx}px`
  if (box.maxHeightPx > 0) style.maxHeight = `${box.maxHeightPx}px`

  if (box.marginAuto === 'top' || box.marginAuto === 'y' || box.marginAuto === 'all') {
    style.marginTop = 'auto'
  }
  if (box.marginAuto === 'right' || box.marginAuto === 'x' || box.marginAuto === 'all') {
    style.marginRight = 'auto'
  }
  if (box.marginAuto === 'bottom' || box.marginAuto === 'y' || box.marginAuto === 'all') {
    style.marginBottom = 'auto'
  }
  if (box.marginAuto === 'left' || box.marginAuto === 'x' || box.marginAuto === 'all') {
    style.marginLeft = 'auto'
  }
  if (box.bgColor) style.backgroundColor = box.bgColor
  if (box.textColor) style.color = box.textColor
  if (box.borderColor) style.borderColor = box.borderColor

  return style
}

const boxFields = {
  widthMode: { type: 'select', options: optionSet(widthModeValues) },
  widthPx: { type: 'number' },
  minWidthPx: { type: 'number' },
  maxWidthPx: { type: 'number' },
  heightMode: { type: 'select', options: optionSet(heightModeValues), visible: false },
  heightPx: { type: 'number', visible: false },
  minHeightPx: { type: 'number', visible: false },
  maxHeightPx: { type: 'number', visible: false },
  padding: { type: 'select', options: optionSet(spaceValues) },
  paddingX: { type: 'select', options: axisOptionSet(axisSpaceValues) },
  paddingY: { type: 'select', options: axisOptionSet(axisSpaceValues) },
  margin: { type: 'select', options: optionSet(spaceValues), visible: false },
  marginX: { type: 'select', options: axisOptionSet(axisSpaceValues), visible: false },
  marginY: { type: 'select', options: axisOptionSet(axisSpaceValues), visible: false },
  marginAuto: { type: 'select', options: optionSet(marginAutoValues) },
  alignSelf: { type: 'select', options: optionSet(alignValues) },
  justifySelf: { type: 'select', options: optionSet(justifySelfValues), visible: false },
  grow: { type: 'select', options: optionSet([0, 1] as const) },
  shrink: { type: 'select', options: optionSet([0, 1] as const) },
  overflow: { type: 'select', options: optionSet(overflowValues), visible: false },
  bgColor: { type: 'text' },
  textColor: { type: 'text' },
  borderColor: { type: 'text' },
} as const

const defaultBox: BoxProps = {
  widthMode: 'auto',
  widthPx: 320,
  minWidthPx: 0,
  maxWidthPx: 0,
  heightMode: 'auto',
  heightPx: 0,
  minHeightPx: 0,
  maxHeightPx: 0,
  padding: 0,
  paddingX: -1,
  paddingY: -1,
  margin: 0,
  marginX: -1,
  marginY: -1,
  marginAuto: 'none',
  alignSelf: 'start',
  justifySelf: 'auto',
  grow: 0,
  shrink: 1,
  overflow: 'visible',
  bgColor: '',
  textColor: '',
  borderColor: '',
}

const defaultPageProps = {
  ...defaultBox,
  widthMode: 'full' as const,
  alignSelf: 'stretch' as const,
  maxContentWidthPx: 1200,
  centerContent: true,
  gap: 24 as Space,
  background: 'canvas' as SurfaceTone,
  padding: 24 as Space,
}

const defaultStackProps = {
  ...defaultBox,
  direction: 'vertical' as Direction,
  wrap: 'nowrap' as WrapMode,
  gap: 16 as Space,
  alignItems: 'start' as Align,
  justifyContent: 'start' as Justify,
  showFooter: false,
}

const defaultGridProps = {
  ...defaultBox,
  widthMode: 'full' as WidthMode,
  alignSelf: 'stretch' as Align,
  mode: 'auto-fit' as const,
  columns: 3,
  minColumnWidthPx: 280,
  gap: 24 as Space,
  alignItems: 'stretch' as Align,
  justifyItems: 'stretch' as Align,
}

const defaultCardProps = {
  ...defaultBox,
  title: '',
  subtitle: '',
  border: true,
  shadow: 'md' as ShadowTone,
  radius: 16,
  background: 'elevated' as SurfaceTone,
  contentGap: 12 as Space,
  layout: 'flow' as const,
  showFooter: false,
  padding: 20 as Space,
  widthMode: 'full' as WidthMode,
  alignSelf: 'stretch' as Align,
}

const defaultTextProps = {
  ...defaultBox,
  text: '',
  role: 'body' as TextRole,
  align: 'left' as const,
  maxLines: 0,
  size: 'md' as TextSize,
  weight: 'regular' as TextWeight,
  tone: 'default' as TextTone,
}

const defaultButtonProps = {
  ...defaultBox,
  label: 'Button',
  tone: 'secondary' as ButtonTone,
  size: 'md' as ButtonSize,
  fullWidth: false,
  minWidthPx: 112,
}

const defaultBadgeProps = {
  ...defaultBox,
  text: '',
  tone: 'default' as const,
}

const defaultDividerProps = {
  ...defaultBox,
  orientation: 'horizontal' as const,
  label: '',
}

const defaultImageProps = {
  ...defaultBox,
  src: '',
  alt: '',
  fit: 'cover' as const,
  aspectRatio: 'auto' as const,
  radius: 12,
  widthMode: 'full' as WidthMode,
}

export const showcase6Config: Config<Showcase6Components> = {
  components: {
    PageBlock: {
      inline: true,
      fields: {
        ...boxFields,
        maxContentWidthPx: { type: 'number' },
        centerContent: { type: 'select', options: optionSet([true, false] as const) },
        gap: { type: 'select', options: optionSet(spaceValues) },
        background: {
          type: 'select',
          options: optionSet(['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const),
        },
        content: { type: 'slot', allow: SLOT_ALLOW as string[] },
      },
      render: ({ content: Content, maxContentWidthPx, centerContent, gap, background, puck, ...box }) => (
        <section ref={puck.dragRef ?? undefined} className="showcase6-page" style={boxToStyle(box)}>
          <div
            className={`showcase6-page-inner showcase6-surface-${background}`}
            style={
              {
                '--s6-page-max': `${Math.max(320, Math.min(1600, maxContentWidthPx || 1200))}px`,
                '--s6-page-gap': `${gap}px`,
                '--s6-page-margin-inline': centerContent ? 'auto' : '0px',
              } as React.CSSProperties
            }
          >
            {Content ? <Content /> : null}
          </div>
        </section>
      ),
    },
    StackBlock: {
      inline: true,
      fields: {
        ...boxFields,
        direction: { type: 'select', options: optionSet(directionValues) },
        wrap: { type: 'select', options: optionSet(wrapValues) },
        gap: { type: 'select', options: optionSet(spaceValues) },
        alignItems: { type: 'select', options: optionSet(alignValues) },
        justifyContent: { type: 'select', options: optionSet(justifyValues) },
        showFooter: { type: 'select', options: optionSet([true, false] as const) },
        content: { type: 'slot', allow: SLOT_ALLOW as string[] },
        footer: { type: 'slot', allow: SLOT_ALLOW as string[] },
      },
      render: ({
        content: Content,
        footer: Footer,
        direction,
        wrap,
        gap,
        alignItems,
        justifyContent,
        showFooter,
        puck,
        ...box
      }) => (
        <section
          ref={puck.dragRef ?? undefined}
          className="showcase6-stack"
          style={
            {
              ...boxToStyle(box),
              '--s6-gap': `${gap}px`,
            } as React.CSSProperties
          }
        >
          <div
            className="showcase6-stack-zone"
            style={
              {
                '--s6-direction': direction === 'horizontal' ? 'row' : 'column',
                '--s6-wrap': wrap,
                '--s6-align': alignToCss(alignItems),
                '--s6-justify': justifyToCss(justifyContent),
              } as React.CSSProperties
            }
          >
            {Content ? <Content /> : null}
          </div>
          {showFooter ? <div className="showcase6-stack-footer-slot">{Footer ? <Footer /> : null}</div> : null}
        </section>
      ),
    },
    GridBlock: {
      inline: true,
      fields: {
        ...boxFields,
        mode: { type: 'select', options: optionSet(['fixed', 'auto-fit'] as const) },
        columns: { type: 'number' },
        minColumnWidthPx: { type: 'number' },
        gap: { type: 'select', options: optionSet(spaceValues) },
        alignItems: { type: 'select', options: optionSet(alignValues) },
        justifyItems: { type: 'select', options: optionSet(alignValues) },
        content: { type: 'slot', allow: SLOT_ALLOW as string[] },
      },
      render: ({
        content: Content,
        mode,
        columns,
        minColumnWidthPx,
        gap,
        alignItems,
        justifyItems,
        puck,
        ...box
      }) => (
        <section ref={puck.dragRef ?? undefined} className="showcase6-grid" style={boxToStyle(box)}>
          <div
            className="showcase6-grid-zone"
            style={
              {
                '--s6-grid-template':
                  mode === 'fixed'
                    ? `repeat(${Math.max(1, Math.min(8, columns || 1))}, minmax(${Math.max(160, minColumnWidthPx || 160)}px, 1fr))`
                    : `repeat(auto-fit, minmax(${Math.max(160, minColumnWidthPx || 160)}px, 1fr))`,
                '--s6-gap': `${gap}px`,
                '--s6-align': alignToCss(alignItems),
                '--s6-justify-items': alignToGridCss(justifyItems),
              } as React.CSSProperties
            }
          >
            {Content ? <Content /> : null}
          </div>
        </section>
      ),
    },
    CardBlock: {
      inline: true,
      fields: {
        ...boxFields,
        title: { type: 'text' },
        subtitle: { type: 'textarea' },
        border: { type: 'select', options: optionSet([true, false] as const) },
        shadow: { type: 'select', options: optionSet(['none', 'sm', 'md', 'lg'] as const) },
        radius: { type: 'select', options: optionSet(radiusValues) },
        background: {
          type: 'select',
          options: optionSet(['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const),
        },
        contentGap: { type: 'select', options: optionSet(spaceValues) },
        layout: { type: 'select', options: optionSet(['flow', 'space-between'] as const) },
        showFooter: { type: 'select', options: optionSet([true, false] as const) },
        content: { type: 'slot', allow: SLOT_ALLOW as string[] },
        footer: { type: 'slot', allow: SLOT_ALLOW as string[] },
      },
      render: ({
        content: Content,
        footer: Footer,
        title,
        subtitle,
        border,
        shadow,
        radius,
        background,
        contentGap,
        layout,
        showFooter,
        puck,
        ...box
      }) => (
        <article
          ref={puck.dragRef ?? undefined}
          className={`showcase6-card showcase6-surface-${background}`}
          style={
            {
              ...boxToStyle(box),
              border: border ? '1px solid var(--s6-border)' : 'none',
              borderRadius: `${radius}px`,
              boxShadow:
                shadow === 'lg'
                  ? '0 18px 36px rgba(15, 23, 42, 0.17)'
                  : shadow === 'md'
                    ? '0 10px 24px rgba(15, 23, 42, 0.14)'
                    : shadow === 'sm'
                      ? '0 4px 12px rgba(15, 23, 42, 0.1)'
                      : 'none',
              '--s6-card-gap': `${contentGap}px`,
              '--s6-card-justify': layout === 'space-between' ? 'space-between' : 'flex-start',
            } as React.CSSProperties
          }
        >
          {title || subtitle ? (
            <header className="showcase6-card-header">
              {title ? <h3>{title}</h3> : null}
              {subtitle ? <p className="showcase6-subtitle">{subtitle}</p> : null}
            </header>
          ) : null}
          <div className="showcase6-card-slot">{Content ? <Content /> : null}</div>
          {showFooter ? <div className="showcase6-card-footer-slot">{Footer ? <Footer /> : null}</div> : null}
        </article>
      ),
    },
    TextBlock: {
      inline: true,
      fields: {
        ...boxFields,
        text: { type: 'textarea' },
        role: { type: 'select', options: optionSet(['title', 'lead', 'body', 'caption', 'muted'] as const) },
        align: { type: 'select', options: optionSet(['left', 'center', 'right'] as const) },
        maxLines: { type: 'number' },
        size: { type: 'select', options: optionSet(['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const) },
        weight: { type: 'select', options: optionSet(['regular', 'medium', 'semibold', 'bold'] as const) },
        tone: { type: 'select', options: optionSet(['default', 'muted', 'subtle', 'inverse', 'accent'] as const) },
      },
      render: ({ text, role, align, maxLines, size, weight, tone, puck, ...box }) => (
        <p
          ref={puck.dragRef ?? undefined}
          className={`showcase6-text showcase6-text-${role} showcase6-text-tone-${tone}`}
          style={{
            ...boxToStyle(box),
            textAlign: align,
            fontSize: textSizeToCss[size],
            fontWeight: textWeightToCss[weight],
            ...(maxLines > 0
              ? {
                  display: '-webkit-box',
                  WebkitLineClamp: maxLines,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }
              : {}),
          }}
        >
          {text}
        </p>
      ),
    },
    ButtonBlock: {
      inline: true,
      fields: {
        ...boxFields,
        label: { type: 'text' },
        tone: {
          type: 'select',
          options: optionSet(['primary', 'secondary', 'danger', 'success', 'outline', 'ghost'] as const),
        },
        size: { type: 'select', options: optionSet(['sm', 'md', 'lg'] as const) },
        fullWidth: { type: 'select', options: optionSet([true, false] as const) },
      },
      render: ({ label, tone, size, fullWidth, puck, ...box }) => (
        <button
          ref={puck.dragRef ?? undefined}
          type="button"
          className={`showcase6-button showcase6-button-${tone} showcase6-button-${size}`}
          style={{
            ...boxToStyle(box),
            width: fullWidth ? '100%' : boxToStyle(box).width,
          }}
        >
          {label}
        </button>
      ),
    },
    BadgeBlock: {
      inline: true,
      fields: {
        ...boxFields,
        text: { type: 'text' },
        tone: {
          type: 'select',
          options: optionSet(['default', 'secondary', 'danger', 'outline', 'success'] as const),
        },
      },
      render: ({ text, tone, puck, ...box }) => (
        <span
          ref={puck.dragRef ?? undefined}
          className={`showcase6-badge showcase6-badge-${tone}`}
          style={boxToStyle(box)}
        >
          {text}
        </span>
      ),
    },
    DividerBlock: {
      inline: true,
      fields: {
        ...boxFields,
        orientation: { type: 'select', options: optionSet(['horizontal', 'vertical'] as const) },
        label: { type: 'text' },
      },
      render: ({ orientation, label, puck, ...box }) => (
        <div
          ref={puck.dragRef ?? undefined}
          className={`showcase6-divider showcase6-divider-${orientation}`}
          style={boxToStyle(box)}
        >
          {label ? <span className="showcase6-divider-label">{label}</span> : null}
        </div>
      ),
    },
    ImageBlock: {
      inline: true,
      fields: {
        ...boxFields,
        src: { type: 'text' },
        alt: { type: 'text' },
        fit: { type: 'select', options: optionSet(['cover', 'contain'] as const) },
        aspectRatio: { type: 'select', options: optionSet(['auto', '1:1', '4:3', '16:9', '3:2'] as const) },
        radius: { type: 'select', options: optionSet(radiusValues) },
      },
      render: ({ src, alt, fit, aspectRatio, radius, puck, ...box }) => (
        <div ref={puck.dragRef ?? undefined} className="showcase6-image-wrap" style={boxToStyle(box)}>
          {src ? (
            <img
              src={src}
              alt={alt || 'image'}
              className="showcase6-image"
              style={{
                objectFit: fit,
                aspectRatio: aspectRatio === 'auto' ? undefined : aspectRatio,
                borderRadius: `${radius}px`,
              }}
            />
          ) : (
            <div className="showcase6-image-empty">No image</div>
          )}
        </div>
      ),
    },
  },
  root: {
    render: ({ children }) => <div className="showcase6-root">{children}</div>,
  },
}

const spaceSchema = z.union(spaceValues.map((value) => z.literal(value)) as [z.ZodLiteral<0>, ...z.ZodLiteral<number>[]])
const axisSpaceSchema = z.union(
  axisSpaceValues.map((value) => z.literal(value)) as [z.ZodLiteral<-1>, ...z.ZodLiteral<number>[]],
)
const radiusSchema = z.union(
  radiusValues.map((value) => z.literal(value)) as [z.ZodLiteral<0>, ...z.ZodLiteral<number>[]],
)

const boxInputSchema = z
  .object({
    widthMode: z.enum(widthModeValues).optional(),
    widthPx: z.number().int().min(0).max(1600).optional(),
    minWidthPx: z.number().int().min(0).max(1600).optional(),
    maxWidthPx: z.number().int().min(0).max(2000).optional(),
    heightMode: z.enum(heightModeValues).optional(),
    heightPx: z.number().int().min(0).max(2000).optional(),
    minHeightPx: z.number().int().min(0).max(2000).optional(),
    maxHeightPx: z.number().int().min(0).max(2400).optional(),
    padding: spaceSchema.optional(),
    paddingX: axisSpaceSchema.optional(),
    paddingY: axisSpaceSchema.optional(),
    margin: spaceSchema.optional(),
    marginX: axisSpaceSchema.optional(),
    marginY: axisSpaceSchema.optional(),
    marginAuto: z.enum(marginAutoValues).optional(),
    alignSelf: z.enum(alignValues).optional(),
    justifySelf: z.enum(justifySelfValues).optional(),
    grow: z.union([z.literal(0), z.literal(1)]).optional(),
    shrink: z.union([z.literal(0), z.literal(1)]).optional(),
    overflow: z.enum(overflowValues).optional(),
    bgColor: z.string().max(64).optional(),
    textColor: z.string().max(64).optional(),
    borderColor: z.string().max(64).optional(),
  })
  .strict()

const pageNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('page'),
  props: boxInputSchema
    .extend({
      maxContentWidthPx: z.number().int().min(320).max(1600).optional(),
      centerContent: z.boolean().optional(),
      gap: spaceSchema.optional(),
      background: z.enum(['canvas', 'subtle', 'elevated', 'inset', 'inverse']).optional(),
    })
    .strict()
    .optional(),
})

const stackNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('stack'),
  props: boxInputSchema
    .extend({
      direction: z.enum(directionValues).optional(),
      wrap: z.enum(wrapValues).optional(),
      gap: spaceSchema.optional(),
      alignItems: z.enum(alignValues).optional(),
      justifyContent: z.enum(justifyValues).optional(),
      showFooter: z.boolean().optional(),
    })
    .strict()
    .optional(),
})

const gridNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('grid'),
  props: boxInputSchema
    .extend({
      mode: z.enum(['fixed', 'auto-fit']).optional(),
      columns: z.number().int().min(1).max(8).optional(),
      minColumnWidthPx: z.number().int().min(160).max(560).optional(),
      gap: spaceSchema.optional(),
      alignItems: z.enum(alignValues).optional(),
      justifyItems: z.enum(alignValues).optional(),
    })
    .strict()
    .optional(),
})

const cardNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('card'),
  props: boxInputSchema
    .extend({
      title: z.string().optional(),
      subtitle: z.string().optional(),
      border: z.boolean().optional(),
      shadow: z.enum(['none', 'sm', 'md', 'lg']).optional(),
      radius: radiusSchema.optional(),
      background: z.enum(['canvas', 'subtle', 'elevated', 'inset', 'inverse']).optional(),
      contentGap: spaceSchema.optional(),
      layout: z.enum(['flow', 'space-between']).optional(),
      showFooter: z.boolean().optional(),
    })
    .strict()
    .optional(),
})

const textNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('text'),
  props: boxInputSchema
    .extend({
      text: z.string().optional(),
      role: z.enum(['title', 'lead', 'body', 'caption', 'muted']).optional(),
      align: z.enum(['left', 'center', 'right']).optional(),
      maxLines: z.number().int().min(0).max(8).optional(),
      size: z.enum(['xs', 'sm', 'md', 'lg', 'xl', '2xl']).optional(),
      weight: z.enum(['regular', 'medium', 'semibold', 'bold']).optional(),
      tone: z.enum(['default', 'muted', 'subtle', 'inverse', 'accent']).optional(),
    })
    .strict()
    .optional(),
})

const buttonNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('button'),
  props: boxInputSchema
    .extend({
      label: z.string().optional(),
      tone: z.enum(['primary', 'secondary', 'danger', 'success', 'outline', 'ghost']).optional(),
      size: z.enum(['sm', 'md', 'lg']).optional(),
      fullWidth: z.boolean().optional(),
    })
    .strict()
    .optional(),
})

const badgeNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('badge'),
  props: boxInputSchema
    .extend({
      text: z.string().optional(),
      tone: z.enum(['default', 'secondary', 'danger', 'outline', 'success']).optional(),
    })
    .strict()
    .optional(),
})

const dividerNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('divider'),
  props: boxInputSchema
    .extend({
      orientation: z.enum(['horizontal', 'vertical']).optional(),
      label: z.string().optional(),
    })
    .strict()
    .optional(),
})

const imageNodeSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.literal('image'),
  props: boxInputSchema
    .extend({
      src: z.string().optional(),
      alt: z.string().optional(),
      fit: z.enum(['cover', 'contain']).optional(),
      aspectRatio: z.enum(['auto', '1:1', '4:3', '16:9', '3:2']).optional(),
      radius: radiusSchema.optional(),
    })
    .strict()
    .optional(),
})

type LayoutPageNode = z.infer<typeof pageNodeSchema> & { children?: LayoutNodeV3[] }
type LayoutStackNode = z.infer<typeof stackNodeSchema> & { children?: LayoutNodeV3[]; footer?: LayoutNodeV3[] }
type LayoutGridNode = z.infer<typeof gridNodeSchema> & { children?: LayoutNodeV3[] }
type LayoutCardNode = z.infer<typeof cardNodeSchema> & { children?: LayoutNodeV3[]; footer?: LayoutNodeV3[] }
type LayoutTextNode = z.infer<typeof textNodeSchema>
type LayoutButtonNode = z.infer<typeof buttonNodeSchema>
type LayoutBadgeNode = z.infer<typeof badgeNodeSchema>
type LayoutDividerNode = z.infer<typeof dividerNodeSchema>
type LayoutImageNode = z.infer<typeof imageNodeSchema>
type LayoutNodeV3 =
  | LayoutPageNode
  | LayoutStackNode
  | LayoutGridNode
  | LayoutCardNode
  | LayoutTextNode
  | LayoutButtonNode
  | LayoutBadgeNode
  | LayoutDividerNode
  | LayoutImageNode

const layoutNodeV3Schema: z.ZodType<LayoutNodeV3> = z.lazy(() =>
  z.discriminatedUnion('type', [
    pageNodeSchema.extend({
      children: z.array(layoutNodeV3Schema).optional(),
    }),
    stackNodeSchema.extend({
      children: z.array(layoutNodeV3Schema).optional(),
      footer: z.array(layoutNodeV3Schema).optional(),
    }),
    gridNodeSchema.extend({
      children: z.array(layoutNodeV3Schema).optional(),
    }),
    cardNodeSchema.extend({
      children: z.array(layoutNodeV3Schema).optional(),
      footer: z.array(layoutNodeV3Schema).optional(),
    }),
    textNodeSchema,
    buttonNodeSchema,
    badgeNodeSchema,
    dividerNodeSchema,
    imageNodeSchema,
  ]),
)

export const layoutSpecV3Schema = z
  .object({
    version: z.literal('3').optional(),
    root: layoutNodeV3Schema,
  })
  .strict()

export type LayoutSpecV3 = z.infer<typeof layoutSpecV3Schema>
export type Showcase6InternalSpec = LayoutSpecV3
export const showcase6InternalSpecSchema = layoutSpecV3Schema
export type Showcase6PuckSpec = Showcase6Data

const sanitizeForOpenAI = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sanitizeForOpenAI)
  if (!value || typeof value !== 'object') return value

  const out: Record<string, unknown> = {}
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (key === '$schema') continue
    if (key === 'oneOf') {
      out.anyOf = sanitizeForOpenAI(inner)
      continue
    }
    out[key] = sanitizeForOpenAI(inner)
  }
  return out
}

export const SHOWCASE6_SYSTEM_PROMPT = [
  'You generate LayoutSpec V3 JSON for a modern UI editor.',
  'Output exactly one JSON object matching the schema.',
  'No markdown, no prose.',
  'Prefer compact JSON: omit any prop that can use defaults.',
  'Only include explicit props when needed to satisfy user intent.',
  'Design defaults and rules:',
  '- Use modern spacing rhythm (16/20/24/32) and avoid tight layouts.',
  '- For cards side by side, use horizontal stack, wrap as needed, and equal-height cards.',
  '- Do not use justifyContent=between/around/evenly unless user asks for spread.',
  '- Prefer centered page containers and bounded content width for dashboards/pricing.',
  '- For button rows, use horizontal stack, nowrap, and explicit gap.',
  '- To align one item to the end of a flex axis, use marginAuto (top in column layouts, left in row layouts).',
  '- Use bgColor/textColor/borderColor for custom hex or css colors when needed (e.g. swatches).',
  '- Avoid placeholder/empty blocks.',
].join('\n')

export const SHOWCASE6_RESPONSE_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'layout_spec_v3',
    strict: false,
    schema: sanitizeForOpenAI(z.toJSONSchema(showcase6InternalSpecSchema)),
  },
} as const

const asRecord = (value: unknown): Record<string, unknown> | null => {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

const pickEnum = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T
  }
  return fallback
}

const pickInt = (value: unknown, fallback: number, min: number, max: number) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(min, Math.min(max, Math.round(value)))
  }
  return fallback
}

const pickBool = (value: unknown, fallback: boolean) => {
  if (typeof value === 'boolean') return value
  return fallback
}

const parseSpace = (value: unknown, fallback: Space): Space => {
  if (typeof value === 'number' && (spaceValues as readonly number[]).includes(value)) {
    return value as Space
  }
  return fallback
}

const parseAxisSpace = (value: unknown, fallback: Space | -1): Space | -1 => {
  if (typeof value === 'number' && (axisSpaceValues as readonly number[]).includes(value)) {
    return value as Space | -1
  }
  return fallback
}

const parseRadius = (value: unknown, fallback: 0 | 4 | 8 | 12 | 16 | 20 | 24): 0 | 4 | 8 | 12 | 16 | 20 | 24 => {
  if (typeof value === 'number' && (radiusValues as readonly number[]).includes(value)) {
    return value as 0 | 4 | 8 | 12 | 16 | 20 | 24
  }
  return fallback
}

const parseColor = (value: unknown, fallback = ''): string => {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed.length <= 64 ? trimmed : trimmed.slice(0, 64)
}

const sanitizeId = (value: string): string => {
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return cleaned || 'node'
}

const RESERVED_NODE_IDS = new Set<string>(['root'])

const nextUniqueId = (id: string, used: Set<string>): string => {
  const cleaned = sanitizeId(id)
  const base = RESERVED_NODE_IDS.has(cleaned) ? `${cleaned}-node` : cleaned
  if (!used.has(base) && !RESERVED_NODE_IDS.has(base)) {
    used.add(base)
    return base
  }

  let suffix = 2
  let candidate = `${base}-${suffix}`
  while (used.has(candidate) || RESERVED_NODE_IDS.has(candidate)) {
    suffix += 1
    candidate = `${base}-${suffix}`
  }
  used.add(candidate)
  return candidate
}

const parseBoxProps = (props: Record<string, unknown>): Partial<BoxProps> => {
  const out: Partial<BoxProps> = {}
  const hasOwn = (key: string) => Object.prototype.hasOwnProperty.call(props, key)

  if (hasOwn('widthMode')) out.widthMode = pickEnum(props.widthMode, widthModeValues, defaultBox.widthMode)
  if (hasOwn('widthPx')) out.widthPx = pickInt(props.widthPx, defaultBox.widthPx, 0, 1600)
  if (hasOwn('minWidthPx')) out.minWidthPx = pickInt(props.minWidthPx, defaultBox.minWidthPx, 0, 1600)
  if (hasOwn('maxWidthPx')) out.maxWidthPx = pickInt(props.maxWidthPx, defaultBox.maxWidthPx, 0, 2000)
  if (hasOwn('heightMode')) out.heightMode = pickEnum(props.heightMode, heightModeValues, defaultBox.heightMode)
  if (hasOwn('heightPx')) out.heightPx = pickInt(props.heightPx, defaultBox.heightPx, 0, 2000)
  if (hasOwn('minHeightPx')) out.minHeightPx = pickInt(props.minHeightPx, defaultBox.minHeightPx, 0, 2000)
  if (hasOwn('maxHeightPx')) out.maxHeightPx = pickInt(props.maxHeightPx, defaultBox.maxHeightPx, 0, 2400)
  if (hasOwn('padding')) out.padding = parseSpace(props.padding, defaultBox.padding)
  if (hasOwn('paddingX')) out.paddingX = parseAxisSpace(props.paddingX, defaultBox.paddingX)
  if (hasOwn('paddingY')) out.paddingY = parseAxisSpace(props.paddingY, defaultBox.paddingY)
  if (hasOwn('margin')) out.margin = parseSpace(props.margin, defaultBox.margin)
  if (hasOwn('marginX')) out.marginX = parseAxisSpace(props.marginX, defaultBox.marginX)
  if (hasOwn('marginY')) out.marginY = parseAxisSpace(props.marginY, defaultBox.marginY)
  if (hasOwn('marginAuto')) out.marginAuto = pickEnum(props.marginAuto, marginAutoValues, defaultBox.marginAuto)
  if (hasOwn('alignSelf')) out.alignSelf = pickEnum(props.alignSelf, alignValues, defaultBox.alignSelf)
  if (hasOwn('justifySelf')) out.justifySelf = pickEnum(props.justifySelf, justifySelfValues, defaultBox.justifySelf)
  if (hasOwn('grow')) out.grow = pickInt(props.grow, defaultBox.grow, 0, 1) as 0 | 1
  if (hasOwn('shrink')) out.shrink = pickInt(props.shrink, defaultBox.shrink, 0, 1) as 0 | 1
  if (hasOwn('overflow')) out.overflow = pickEnum(props.overflow, overflowValues, defaultBox.overflow)
  if (hasOwn('bgColor')) out.bgColor = parseColor(props.bgColor, defaultBox.bgColor)
  if (hasOwn('textColor')) out.textColor = parseColor(props.textColor, defaultBox.textColor)
  if (hasOwn('borderColor')) out.borderColor = parseColor(props.borderColor, defaultBox.borderColor)

  return out
}

const withChildren = (node: LayoutNodeV3): node is LayoutPageNode | LayoutStackNode | LayoutGridNode | LayoutCardNode =>
  node.type === 'page' || node.type === 'stack' || node.type === 'grid' || node.type === 'card'

const normalizeLayoutNodeV3Ids = (node: LayoutNodeV3, used: Set<string>, path: string): LayoutNodeV3 => {
  const idCandidate = typeof node.id === 'string' && node.id.trim() ? node.id : `${node.type}-${path}`
  const normalizedId = nextUniqueId(idCandidate, used)

  if (!withChildren(node)) {
    return { ...node, id: normalizedId }
  }

  const children = Array.isArray(node.children) ? node.children : []
  const normalizedNode: LayoutPageNode | LayoutStackNode | LayoutGridNode | LayoutCardNode = {
    ...node,
    id: normalizedId,
    children: children.map((child, index) => normalizeLayoutNodeV3Ids(child, used, `${path}-${index + 1}`)),
  }

  if (node.type === 'stack' || node.type === 'card') {
    const normalizedWithFooter = normalizedNode as LayoutStackNode | LayoutCardNode
    if (Array.isArray(node.footer)) {
      normalizedWithFooter.footer = node.footer.map((child, index) =>
        normalizeLayoutNodeV3Ids(child, used, `${path}-f-${index + 1}`),
      )
    }
  }

  return normalizedNode
}

export const normalizeLayoutSpecV3Ids = (layout: LayoutSpecV3): LayoutSpecV3 => ({
  version: '3',
  root: normalizeLayoutNodeV3Ids(layout.root, new Set<string>(), 'root'),
})

const mapNodeToPuck = (node: LayoutNodeV3): Showcase6Node => {
  const props = asRecord(node.props) ?? {}
  const box = parseBoxProps(props)
  const nodeId = typeof node.id === 'string' && node.id.trim() ? node.id : 'node'

  if (node.type === 'page') {
    return {
      type: 'PageBlock',
      props: {
        ...defaultPageProps,
        ...box,
        id: nodeId,
        maxContentWidthPx: pickInt(props.maxContentWidthPx, defaultPageProps.maxContentWidthPx, 320, 1600),
        centerContent: pickBool(props.centerContent, defaultPageProps.centerContent),
        gap: parseSpace(props.gap, defaultPageProps.gap),
        background: pickEnum(
          props.background,
          ['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const,
          defaultPageProps.background,
        ),
        content: (Array.isArray(node.children) ? node.children : []).map(mapNodeToPuck),
      },
    }
  }

  if (node.type === 'stack') {
    const footerChildren = Array.isArray(node.footer) ? node.footer : []
    return {
      type: 'StackBlock',
      props: {
        ...defaultStackProps,
        ...box,
        id: nodeId,
        direction: pickEnum(props.direction, directionValues, defaultStackProps.direction),
        wrap: pickEnum(props.wrap, wrapValues, defaultStackProps.wrap),
        gap: parseSpace(props.gap, defaultStackProps.gap),
        alignItems: pickEnum(props.alignItems, alignValues, defaultStackProps.alignItems),
        justifyContent: pickEnum(props.justifyContent, justifyValues, defaultStackProps.justifyContent),
        showFooter: footerChildren.length > 0,
        content: (Array.isArray(node.children) ? node.children : []).map(mapNodeToPuck),
        footer: footerChildren.map(mapNodeToPuck),
      },
    }
  }

  if (node.type === 'grid') {
    return {
      type: 'GridBlock',
      props: {
        ...defaultGridProps,
        ...box,
        id: nodeId,
        mode: pickEnum(props.mode, ['fixed', 'auto-fit'] as const, defaultGridProps.mode),
        columns: pickInt(props.columns, defaultGridProps.columns, 1, 8),
        minColumnWidthPx: pickInt(props.minColumnWidthPx, defaultGridProps.minColumnWidthPx, 160, 560),
        gap: parseSpace(props.gap, defaultGridProps.gap),
        alignItems: pickEnum(props.alignItems, alignValues, defaultGridProps.alignItems),
        justifyItems: pickEnum(props.justifyItems, alignValues, defaultGridProps.justifyItems),
        content: (Array.isArray(node.children) ? node.children : []).map(mapNodeToPuck),
      },
    }
  }

  if (node.type === 'card') {
    const footerChildren = Array.isArray(node.footer) ? node.footer : []
    return {
      type: 'CardBlock',
      props: {
        ...defaultCardProps,
        ...box,
        id: nodeId,
        title: typeof props.title === 'string' ? props.title : defaultCardProps.title,
        subtitle: typeof props.subtitle === 'string' ? props.subtitle : defaultCardProps.subtitle,
        border: typeof props.border === 'boolean' ? props.border : defaultCardProps.border,
        shadow: pickEnum(props.shadow, ['none', 'sm', 'md', 'lg'] as const, defaultCardProps.shadow),
        radius: parseRadius(props.radius, defaultCardProps.radius as 0 | 4 | 8 | 12 | 16 | 20 | 24),
        background: pickEnum(
          props.background,
          ['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const,
          defaultCardProps.background,
        ),
        contentGap: parseSpace(props.contentGap, defaultCardProps.contentGap),
        layout: pickEnum(props.layout, ['flow', 'space-between'] as const, defaultCardProps.layout),
        showFooter: footerChildren.length > 0,
        content: (Array.isArray(node.children) ? node.children : []).map(mapNodeToPuck),
        footer: footerChildren.map(mapNodeToPuck),
      },
    }
  }

  if (node.type === 'text') {
    return {
      type: 'TextBlock',
      props: {
        ...defaultTextProps,
        ...box,
        id: nodeId,
        text: typeof props.text === 'string' ? props.text : defaultTextProps.text,
        role: pickEnum(props.role, ['title', 'lead', 'body', 'caption', 'muted'] as const, defaultTextProps.role),
        align: pickEnum(props.align, ['left', 'center', 'right'] as const, defaultTextProps.align),
        maxLines: pickInt(props.maxLines, defaultTextProps.maxLines, 0, 8),
        size: pickEnum(props.size, ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const, defaultTextProps.size),
        weight: pickEnum(
          props.weight,
          ['regular', 'medium', 'semibold', 'bold'] as const,
          defaultTextProps.weight,
        ),
        tone: pickEnum(
          props.tone,
          ['default', 'muted', 'subtle', 'inverse', 'accent'] as const,
          defaultTextProps.tone,
        ),
      },
    }
  }

  if (node.type === 'button') {
    return {
      type: 'ButtonBlock',
      props: {
        ...defaultButtonProps,
        ...box,
        id: nodeId,
        label: typeof props.label === 'string' ? props.label : defaultButtonProps.label,
        tone: pickEnum(
          props.tone,
          ['primary', 'secondary', 'danger', 'success', 'outline', 'ghost'] as const,
          defaultButtonProps.tone,
        ),
        size: pickEnum(props.size, ['sm', 'md', 'lg'] as const, defaultButtonProps.size),
        fullWidth: typeof props.fullWidth === 'boolean' ? props.fullWidth : defaultButtonProps.fullWidth,
      },
    }
  }

  if (node.type === 'badge') {
    return {
      type: 'BadgeBlock',
      props: {
        ...defaultBadgeProps,
        ...box,
        id: nodeId,
        text: typeof props.text === 'string' ? props.text : defaultBadgeProps.text,
        tone: pickEnum(
          props.tone,
          ['default', 'secondary', 'danger', 'outline', 'success'] as const,
          defaultBadgeProps.tone,
        ),
      },
    }
  }

  if (node.type === 'divider') {
    return {
      type: 'DividerBlock',
      props: {
        ...defaultDividerProps,
        ...box,
        id: nodeId,
        orientation: pickEnum(
          props.orientation,
          ['horizontal', 'vertical'] as const,
          defaultDividerProps.orientation,
        ),
        label: typeof props.label === 'string' ? props.label : defaultDividerProps.label,
      },
    }
  }

  return {
    type: 'ImageBlock',
    props: {
      ...defaultImageProps,
      ...box,
      id: nodeId,
      src: typeof props.src === 'string' ? props.src : defaultImageProps.src,
      alt: typeof props.alt === 'string' ? props.alt : defaultImageProps.alt,
      fit: pickEnum(props.fit, ['cover', 'contain'] as const, defaultImageProps.fit),
      aspectRatio: pickEnum(
        props.aspectRatio,
        ['auto', '1:1', '4:3', '16:9', '3:2'] as const,
        defaultImageProps.aspectRatio,
      ),
      radius: parseRadius(props.radius, defaultImageProps.radius as 0 | 4 | 8 | 12 | 16 | 20 | 24),
    },
  }
}

const dangerousButtonWords = ['delete', 'remove', 'destroy', 'danger']
type PageDataNode = Extract<Showcase6Node, { type: 'PageBlock' }>

const mapChildren = (
  children: Showcase6Node[],
  parentType?: Showcase6Node['type'],
  parentIsHorizontalCardList = false,
): Showcase6Node[] => children.map((child) => applySensibleDefaultsToNode(child, parentType, parentIsHorizontalCardList))

const applySensibleDefaultsToNode = (
  node: Showcase6Node,
  parentType?: Showcase6Node['type'],
  parentIsHorizontalCardList = false,
): Showcase6Node => {
  if (node.type === 'PageBlock') {
    const next: ContainerNode = {
      ...node,
      props: {
        ...node.props,
        padding: node.props.padding === 0 ? defaultPageProps.padding : node.props.padding,
        maxContentWidthPx:
          node.props.maxContentWidthPx <= 0 ? defaultPageProps.maxContentWidthPx : node.props.maxContentWidthPx,
        centerContent: node.props.centerContent,
        gap: node.props.gap < 16 ? 24 : node.props.gap,
        content: mapChildren(node.props.content, 'PageBlock', false),
      },
    }
    return next
  }

  if (node.type === 'StackBlock') {
    const children = mapChildren(node.props.content, 'StackBlock', false)
    const footerChildren = mapChildren(node.props.footer, 'StackBlock', false)
    const allCards = children.length > 0 && children.every((child) => child.type === 'CardBlock')
    const isHorizontalCardList = allCards && node.props.direction === 'horizontal'
    const allButtons = children.length > 0 && children.every((child) => child.type === 'ButtonBlock')

    let next: ContainerNode = {
      ...node,
      props: {
        ...node.props,
        content: children.map((child) =>
          applySensibleDefaultsToNode(child, 'StackBlock', isHorizontalCardList),
        ),
        footer: footerChildren.map((child) =>
          applySensibleDefaultsToNode(child, 'StackBlock', isHorizontalCardList),
        ),
        showFooter: node.props.showFooter || footerChildren.length > 0,
      },
    }

    if (isHorizontalCardList) {
      next = {
        ...next,
        props: {
          ...next.props,
          wrap: 'wrap',
          alignItems: 'stretch',
          justifyContent:
            next.props.justifyContent === 'between' ||
            next.props.justifyContent === 'around' ||
            next.props.justifyContent === 'evenly'
              ? 'start'
              : next.props.justifyContent,
          gap: next.props.gap < 24 ? 24 : next.props.gap,
        },
      }
    }

    if (allButtons && parentType === 'CardBlock') {
      next = {
        ...next,
        props: {
          ...next.props,
          direction: 'horizontal',
          wrap: 'nowrap',
          alignItems: 'center',
          justifyContent: 'start',
          gap: next.props.gap < 12 ? 12 : next.props.gap,
        },
      }
    }

    return next
  }

  if (node.type === 'GridBlock') {
    return {
      ...node,
      props: {
        ...node.props,
        gap: node.props.gap < 20 ? 24 : node.props.gap,
        content: mapChildren(node.props.content, 'GridBlock', false),
      },
    }
  }

  if (node.type === 'CardBlock') {
    const next: ContainerNode = {
      ...node,
      props: {
        ...node.props,
        content: mapChildren(node.props.content, 'CardBlock', parentIsHorizontalCardList),
        footer: mapChildren(node.props.footer, 'CardBlock', parentIsHorizontalCardList),
        showFooter: node.props.showFooter || node.props.footer.length > 0,
      },
    }

    if (next.props.padding < 16) next.props.padding = 20
    if (next.props.contentGap < 8) next.props.contentGap = 12
    if (next.props.radius < 12) next.props.radius = 16
    if (next.props.shadow === 'none') next.props.shadow = 'md'

    if (parentIsHorizontalCardList) {
      if (next.props.widthMode === 'auto') next.props.widthMode = 'fixed'
      if (next.props.widthPx === 0) next.props.widthPx = 320
      if (next.props.minWidthPx === 0) next.props.minWidthPx = 280
      if (next.props.maxWidthPx === 0) next.props.maxWidthPx = 380
      next.props.grow = 0
      next.props.shrink = 0
      next.props.alignSelf = 'stretch'
    }

    return next
  }

  if (node.type === 'TextBlock') {
    const next = { ...node, props: { ...node.props } }
    if (parentType === 'CardBlock' && next.props.role === 'body' && next.props.maxLines === 0) {
      next.props.maxLines = 4
    }
    if (next.props.size === 'md' && next.props.role === 'title') {
      next.props.size = 'xl'
      next.props.weight = next.props.weight === 'regular' ? 'semibold' : next.props.weight
    }
    return next
  }

  if (node.type === 'ButtonBlock') {
    const next = { ...node, props: { ...node.props } }
    if (next.props.minWidthPx === 0) next.props.minWidthPx = 112
    if (next.props.tone === 'secondary') {
      const lower = next.props.label.toLowerCase()
      if (dangerousButtonWords.some((word) => lower.includes(word))) {
        next.props.tone = 'danger'
      }
    }
    return next
  }

  return node
}

const makeDefaultPage = (): PageDataNode => ({
  type: 'PageBlock',
  props: {
    ...defaultPageProps,
    id: 'page-root',
    content: [],
  },
})

const mapBoxToInternalProps = (box: BoxProps): Record<string, unknown> => ({
  widthMode: box.widthMode,
  widthPx: box.widthPx,
  minWidthPx: box.minWidthPx,
  maxWidthPx: box.maxWidthPx,
  heightMode: box.heightMode,
  heightPx: box.heightPx,
  minHeightPx: box.minHeightPx,
  maxHeightPx: box.maxHeightPx,
  padding: box.padding,
  paddingX: box.paddingX,
  paddingY: box.paddingY,
  margin: box.margin,
  marginX: box.marginX,
  marginY: box.marginY,
  marginAuto: box.marginAuto,
  alignSelf: box.alignSelf,
  justifySelf: box.justifySelf,
  grow: box.grow,
  shrink: box.shrink,
  overflow: box.overflow,
  bgColor: box.bgColor,
  textColor: box.textColor,
  borderColor: box.borderColor,
})

const mapPuckNodeToInternalNode = (node: Showcase6Node): LayoutNodeV3 => {
  if (node.type === 'PageBlock') {
    const { id, content, maxContentWidthPx, centerContent, gap, background } = node.props
    return {
      type: 'page',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        maxContentWidthPx,
        centerContent,
        gap,
        background,
      },
      children: content.map(mapPuckNodeToInternalNode),
    }
  }

  if (node.type === 'StackBlock') {
    const { id, content, footer, direction, wrap, gap, alignItems, justifyContent } = node.props
    const mappedFooter = footer.map(mapPuckNodeToInternalNode)
    const internal: LayoutStackNode = {
      type: 'stack',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        direction,
        wrap,
        gap,
        alignItems,
        justifyContent,
      },
      children: content.map(mapPuckNodeToInternalNode),
    }
    if (mappedFooter.length > 0) internal.footer = mappedFooter
    return internal
  }

  if (node.type === 'GridBlock') {
    const { id, content, mode, columns, minColumnWidthPx, gap, alignItems, justifyItems } = node.props
    return {
      type: 'grid',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        mode,
        columns,
        minColumnWidthPx,
        gap,
        alignItems,
        justifyItems,
      },
      children: content.map(mapPuckNodeToInternalNode),
    }
  }

  if (node.type === 'CardBlock') {
    const { id, content, footer, title, subtitle, border, shadow, radius, background, contentGap, layout } =
      node.props
    const mappedFooter = footer.map(mapPuckNodeToInternalNode)
    const internal: LayoutCardNode = {
      type: 'card',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        title,
        subtitle,
        border,
        shadow,
        radius,
        background,
        contentGap,
        layout,
      },
      children: content.map(mapPuckNodeToInternalNode),
    }
    if (mappedFooter.length > 0) internal.footer = mappedFooter
    return internal
  }

  if (node.type === 'TextBlock') {
    const { id, text, role, align, maxLines, size, weight, tone } = node.props
    return {
      type: 'text',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        text,
        role,
        align,
        maxLines,
        size,
        weight,
        tone,
      },
    }
  }

  if (node.type === 'ButtonBlock') {
    const { id, label, tone, size, fullWidth } = node.props
    return {
      type: 'button',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        label,
        tone,
        size,
        fullWidth,
      },
    }
  }

  if (node.type === 'BadgeBlock') {
    const { id, text, tone } = node.props
    return {
      type: 'badge',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        text,
        tone,
      },
    }
  }

  if (node.type === 'DividerBlock') {
    const { id, orientation, label } = node.props
    return {
      type: 'divider',
      id,
      props: {
        ...mapBoxToInternalProps(node.props),
        orientation,
        label,
      },
    }
  }

  const { id, src, alt, fit, aspectRatio, radius } = node.props
  return {
    type: 'image',
    id,
    props: {
      ...mapBoxToInternalProps(node.props),
      src,
      alt,
      fit,
      aspectRatio,
      radius,
    },
  }
}

// spec-internal (LLM/schema) -> spec-puck (Puck data)
export const showcase6InternalSpecToPuckSpec = (layout: Showcase6InternalSpec): Showcase6PuckSpec => {
  const mappedRoot = mapNodeToPuck(layout.root)
  const basePage = makeDefaultPage()
  const rootNode: Showcase6Node =
    mappedRoot.type === 'PageBlock'
      ? mappedRoot
      : {
          ...basePage,
          props: {
            ...basePage.props,
            content: [mappedRoot],
          },
        }

  return {
    root: {},
    content: [applySensibleDefaultsToNode(rootNode)],
  }
}

export const layoutSpecV3ToShowcase6Data = showcase6InternalSpecToPuckSpec

// spec-puck (Puck data) -> spec-internal (LLM/schema)
export const showcase6PuckSpecToInternalSpec = (value: Showcase6PuckSpec): Showcase6InternalSpec => {
  const stabilized = stabilizeShowcase6Data(value)
  const mappedRoots = stabilized.content.map(mapPuckNodeToInternalNode)
  const root: LayoutNodeV3 =
    mappedRoots.length === 1
      ? mappedRoots[0]
      : {
          type: 'page',
          id: 'page-root',
          children: mappedRoots,
        }

  return compactLayoutSpecV3(normalizeLayoutSpecV3Ids({ version: '3', root }))
}

const sanitizeShowcase6Node = (value: unknown, used: Set<string>, path: string): Showcase6Node | null => {
  const node = asRecord(value)
  if (!node || typeof node.type !== 'string') return null
  const props = asRecord(node.props) ?? {}
  const box = parseBoxProps(props)
  const id = nextUniqueId(typeof props.id === 'string' ? props.id : `${String(node.type)}-${path}`, used)

  if (node.type === 'PageBlock') {
    const rawContent = Array.isArray(props.content) ? props.content : []
    return {
      type: 'PageBlock',
      props: {
        ...defaultPageProps,
        ...box,
        id,
        maxContentWidthPx: pickInt(props.maxContentWidthPx, defaultPageProps.maxContentWidthPx, 320, 1600),
        centerContent: pickBool(props.centerContent, defaultPageProps.centerContent),
        gap: parseSpace(props.gap, defaultPageProps.gap),
        background: pickEnum(
          props.background,
          ['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const,
          defaultPageProps.background,
        ),
        content: rawContent
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
      },
    }
  }

  if (node.type === 'StackBlock') {
    const rawContent = Array.isArray(props.content) ? props.content : []
    const rawFooter = Array.isArray(props.footer) ? props.footer : []
    return {
      type: 'StackBlock',
      props: {
        ...defaultStackProps,
        ...box,
        id,
        direction: pickEnum(props.direction, directionValues, defaultStackProps.direction),
        wrap: pickEnum(props.wrap, wrapValues, defaultStackProps.wrap),
        gap: parseSpace(props.gap, defaultStackProps.gap),
        alignItems: pickEnum(props.alignItems, alignValues, defaultStackProps.alignItems),
        justifyContent: pickEnum(props.justifyContent, justifyValues, defaultStackProps.justifyContent),
        showFooter: pickBool(props.showFooter, defaultStackProps.showFooter) || rawFooter.length > 0,
        content: rawContent
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
        footer: rawFooter
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-f-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
      },
    }
  }

  if (node.type === 'GridBlock') {
    const rawContent = Array.isArray(props.content) ? props.content : []
    return {
      type: 'GridBlock',
      props: {
        ...defaultGridProps,
        ...box,
        id,
        mode: pickEnum(props.mode, ['fixed', 'auto-fit'] as const, defaultGridProps.mode),
        columns: pickInt(props.columns, defaultGridProps.columns, 1, 8),
        minColumnWidthPx: pickInt(props.minColumnWidthPx, defaultGridProps.minColumnWidthPx, 160, 560),
        gap: parseSpace(props.gap, defaultGridProps.gap),
        alignItems: pickEnum(props.alignItems, alignValues, defaultGridProps.alignItems),
        justifyItems: pickEnum(props.justifyItems, alignValues, defaultGridProps.justifyItems),
        content: rawContent
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
      },
    }
  }

  if (node.type === 'CardBlock') {
    const rawContent = Array.isArray(props.content) ? props.content : []
    const rawFooter = Array.isArray(props.footer) ? props.footer : []
    return {
      type: 'CardBlock',
      props: {
        ...defaultCardProps,
        ...box,
        id,
        title: typeof props.title === 'string' ? props.title : defaultCardProps.title,
        subtitle: typeof props.subtitle === 'string' ? props.subtitle : defaultCardProps.subtitle,
        border: pickBool(props.border, defaultCardProps.border),
        shadow: pickEnum(props.shadow, ['none', 'sm', 'md', 'lg'] as const, defaultCardProps.shadow),
        radius: parseRadius(props.radius, defaultCardProps.radius as 0 | 4 | 8 | 12 | 16 | 20 | 24),
        background: pickEnum(
          props.background,
          ['canvas', 'subtle', 'elevated', 'inset', 'inverse'] as const,
          defaultCardProps.background,
        ),
        contentGap: parseSpace(props.contentGap, defaultCardProps.contentGap),
        layout: pickEnum(props.layout, ['flow', 'space-between'] as const, defaultCardProps.layout),
        showFooter: pickBool(props.showFooter, defaultCardProps.showFooter) || rawFooter.length > 0,
        content: rawContent
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
        footer: rawFooter
          .map((entry, index) => sanitizeShowcase6Node(entry, used, `${path}-f-${index + 1}`))
          .filter((entry): entry is Showcase6Node => Boolean(entry)),
      },
    }
  }

  if (node.type === 'TextBlock') {
    return {
      type: 'TextBlock',
      props: {
        ...defaultTextProps,
        ...box,
        id,
        text: typeof props.text === 'string' ? props.text : defaultTextProps.text,
        role: pickEnum(props.role, ['title', 'lead', 'body', 'caption', 'muted'] as const, defaultTextProps.role),
        align: pickEnum(props.align, ['left', 'center', 'right'] as const, defaultTextProps.align),
        maxLines: pickInt(props.maxLines, defaultTextProps.maxLines, 0, 8),
        size: pickEnum(props.size, ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const, defaultTextProps.size),
        weight: pickEnum(
          props.weight,
          ['regular', 'medium', 'semibold', 'bold'] as const,
          defaultTextProps.weight,
        ),
        tone: pickEnum(
          props.tone,
          ['default', 'muted', 'subtle', 'inverse', 'accent'] as const,
          defaultTextProps.tone,
        ),
      },
    }
  }

  if (node.type === 'ButtonBlock') {
    return {
      type: 'ButtonBlock',
      props: {
        ...defaultButtonProps,
        ...box,
        id,
        label: typeof props.label === 'string' ? props.label : defaultButtonProps.label,
        tone: pickEnum(
          props.tone,
          ['primary', 'secondary', 'danger', 'success', 'outline', 'ghost'] as const,
          defaultButtonProps.tone,
        ),
        size: pickEnum(props.size, ['sm', 'md', 'lg'] as const, defaultButtonProps.size),
        fullWidth: pickBool(props.fullWidth, defaultButtonProps.fullWidth),
      },
    }
  }

  if (node.type === 'BadgeBlock') {
    return {
      type: 'BadgeBlock',
      props: {
        ...defaultBadgeProps,
        ...box,
        id,
        text: typeof props.text === 'string' ? props.text : defaultBadgeProps.text,
        tone: pickEnum(
          props.tone,
          ['default', 'secondary', 'danger', 'outline', 'success'] as const,
          defaultBadgeProps.tone,
        ),
      },
    }
  }

  if (node.type === 'DividerBlock') {
    return {
      type: 'DividerBlock',
      props: {
        ...defaultDividerProps,
        ...box,
        id,
        orientation: pickEnum(
          props.orientation,
          ['horizontal', 'vertical'] as const,
          defaultDividerProps.orientation,
        ),
        label: typeof props.label === 'string' ? props.label : defaultDividerProps.label,
      },
    }
  }

  if (node.type === 'ImageBlock') {
    return {
      type: 'ImageBlock',
      props: {
        ...defaultImageProps,
        ...box,
        id,
        src: typeof props.src === 'string' ? props.src : defaultImageProps.src,
        alt: typeof props.alt === 'string' ? props.alt : defaultImageProps.alt,
        fit: pickEnum(props.fit, ['cover', 'contain'] as const, defaultImageProps.fit),
        aspectRatio: pickEnum(
          props.aspectRatio,
          ['auto', '1:1', '4:3', '16:9', '3:2'] as const,
          defaultImageProps.aspectRatio,
        ),
        radius: parseRadius(props.radius, defaultImageProps.radius as 0 | 4 | 8 | 12 | 16 | 20 | 24),
      },
    }
  }

  return null
}

export const stabilizeShowcase6Data = (value: unknown): Showcase6Data => {
  const data = asRecord(value)
  const rawContent = Array.isArray(data?.content) ? data.content : []
  const used = new Set<string>()
  const content = rawContent
    .map((entry, index) => sanitizeShowcase6Node(entry, used, `root-${index + 1}`))
    .filter((entry): entry is Showcase6Node => Boolean(entry))

  const ensuredContent = content.length > 0 ? content : [makeDefaultPage()]

  return {
    root: {},
    content: ensuredContent.map((entry) => applySensibleDefaultsToNode(entry)),
  }
}

const compactProps = (type: LayoutNodeV3['type'], props: Record<string, unknown>): Record<string, unknown> => {
  const defaultsByType: Record<LayoutNodeV3['type'], Record<string, unknown>> = {
    page: defaultPageProps,
    stack: defaultStackProps,
    grid: defaultGridProps,
    card: defaultCardProps,
    text: defaultTextProps,
    button: defaultButtonProps,
    badge: defaultBadgeProps,
    divider: defaultDividerProps,
    image: defaultImageProps,
  }

  const baseDefaults = defaultsByType[type] ?? {}
  const next: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(props)) {
    if (key === 'content') continue
    if (baseDefaults[key] !== undefined && Object.is(baseDefaults[key], value)) {
      continue
    }
    next[key] = value
  }

  return next
}

const compactNode = (node: LayoutNodeV3): LayoutNodeV3 => {
  const props = asRecord(node.props) ?? {}
  const nextProps = compactProps(node.type, props)

  if (withChildren(node)) {
    const children = Array.isArray(node.children) ? node.children.map(compactNode) : []
    const compacted: LayoutPageNode | LayoutStackNode | LayoutGridNode | LayoutCardNode = {
      type: node.type,
    }
    if (node.id) compacted.id = node.id
    if (Object.keys(nextProps).length > 0) compacted.props = nextProps as never
    if (children.length > 0) compacted.children = children
    if (node.type === 'stack' || node.type === 'card') {
      const compactedWithFooter = compacted as LayoutStackNode | LayoutCardNode
      if (Array.isArray(node.footer)) {
        const footer = node.footer.map(compactNode)
        if (footer.length > 0) compactedWithFooter.footer = footer
      }
    }
    return compacted
  }

  const compacted: LayoutTextNode | LayoutButtonNode | LayoutBadgeNode | LayoutDividerNode | LayoutImageNode = {
    type: node.type,
  }
  if (node.id) compacted.id = node.id
  if (Object.keys(nextProps).length > 0) compacted.props = nextProps as never
  return compacted
}

export const compactLayoutSpecV3 = (layout: LayoutSpecV3): LayoutSpecV3 => ({
  version: '3',
  root: compactNode(layout.root),
})
