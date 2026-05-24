import { Suspense, defineComponent, h } from 'vue'
import { RouterView } from 'vue-router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import type { VNode } from 'vue'

function resolvePageKey(
  pageKey: string | ((route: RouteLocationNormalizedLoaded) => string) | undefined,
  route: RouteLocationNormalizedLoaded,
): string {
  if (typeof pageKey === 'function') return pageKey(route)
  if (typeof pageKey === 'string') return pageKey
  return route.fullPath
}

export const VisuView = defineComponent({
  name: 'VisuView',
  props: {
    name: String,
    route: Object as () => RouteLocationNormalizedLoaded | undefined,
    pageKey: {
      type: [String, Function] as unknown as () =>
        | string
        | ((route: RouteLocationNormalizedLoaded) => string)
        | undefined,
      default: undefined,
    },
  },
  setup(props) {
    return () =>
      h(
        RouterView,
        { name: props.name, route: props.route },
        {
          default: ({
            Component,
            route,
          }: {
            Component: VNode | null
            route: RouteLocationNormalizedLoaded
          }) => {
            if (!Component) return null
            const key = resolvePageKey(props.pageKey, route)
            return h(Suspense, null, {
              default: () => h(Component, { key }),
            })
          },
        },
      )
  },
})
