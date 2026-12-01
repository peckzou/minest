// posthog-js is not shipped: analytics is off in this copy (VITE_POSTHOG_KEY is empty). Anything that did load it gets this.
const noop = () => {};
export default new Proxy({}, { get: () => noop });
