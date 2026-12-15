import { discoverSections } from '../../.vitepress/config/auto-nav'

export default {
  paths: () => discoverSections().map(section => ({ params: { section } }))
}
