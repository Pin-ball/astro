import { defineConfig } from '@neon/config/v1'

export default defineConfig({
  auth: false,
  branch: ({ isDefault, exists }) => (isDefault || exists ? {} : { ttl: '7d' }),
})
