import { computed, defineComponent, h, type Component } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'

function isExternalTo(to: RouteLocationRaw | undefined): boolean {
  if (typeof to !== 'string') return false
  return (
    /^(https?:)?\/\//.test(to) ||
    to.startsWith('mailto:') ||
    to.startsWith('tel:')
  )
}

export const VisuLink = defineComponent({
  name: 'VisuLink',
  inheritAttrs: false,
  props: {
    to: {
      type: [String, Object] as unknown as () => RouteLocationRaw,
      default: undefined,
    },
    href: {
      type: [String, Object] as unknown as () => RouteLocationRaw,
      default: undefined,
    },
    external: { type: Boolean, default: undefined },
    replace: Boolean,
    custom: Boolean,
    target: String,
    rel: String,
    noRel: Boolean,
    activeClass: String,
    exactActiveClass: String,
    ariaCurrentValue: { type: String, default: 'page' },
  },
  setup(props, { slots, attrs }) {
    const router = useRouter()
    const destination = computed(() => props.to ?? props.href)
    const external = computed(() => {
      if (props.external === true) return true
      if (props.external === false) return false
      return isExternalTo(destination.value)
    })

    return () => {
      const to = destination.value
      if (to == null || to === '') return slots.default?.() ?? null

      if (external.value) {
        const href = typeof to === 'string' ? to : router.resolve(to).href
        const rel =
          props.noRel === true
            ? undefined
            : props.rel ??
              (props.target === '_blank' || /^https?:\/\//.test(href)
                ? 'noopener noreferrer'
                : undefined)

        return h(
          'a',
          { ...attrs, href, target: props.target, rel },
          slots.default?.(),
        )
      }

      const { href: _href, ...anchorAttrs } = attrs

      const routerLinkProps = {
        ...anchorAttrs,
        to,
        ...(props.replace ? { replace: true } : {}),
        ...(props.custom ? { custom: true as const } : {}),
        ...(props.activeClass ? { activeClass: props.activeClass } : {}),
        ...(props.exactActiveClass
          ? { exactActiveClass: props.exactActiveClass }
          : {}),
        ariaCurrentValue: props.ariaCurrentValue,
        ...(props.target ? { target: props.target } : {}),
      }

      return h(RouterLink as Component, routerLinkProps, slots)
    }
  },
})
