export const TOKEN_PAGES = {
  github: 'https://github.com/settings/personal-access-tokens/new',
  gitlab: 'https://gitlab.com/-/user_settings/personal_access_tokens',
}

export type CodePlatform = keyof typeof TOKEN_PAGES

export function isCodePlatform(platform: string): platform is CodePlatform {
  return platform in TOKEN_PAGES
}

export const CODE_PLATFORMS = Object.keys(TOKEN_PAGES).filter(isCodePlatform)
