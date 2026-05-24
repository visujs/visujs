/// <reference path="./components-global.d.ts" />

export { fetchServer, useFetch } from './fetch-server.js'
export {
  getSsrContext,
  runWithSsrContext,
  getClientPayload,
  VISUJS_PAYLOAD_KEY,
  type VisujsSsrContext,
} from './ssr-context.js'
export {
  normalizeVisujsError,
  createVisujsError,
  type VisujsError,
} from './error.js'
export {
  useHead,
  createHeadManager,
  setupClientHead,
  attachHeadToSsrPayload,
  VISUJS_HEAD_KEY,
  VISUJS_HEAD_PAYLOAD_KEY,
  type HeadInput,
  type HeadInputSource,
  type HeadAttrs,
  type HeadManager,
} from './head.js'
export { definePageMeta, usePageMeta, type PageMeta } from './page-meta.js'
export { VisuLink, VisuView } from './components/index.js'
