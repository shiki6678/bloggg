import type { DefaultTheme } from 'vitepress'

export const search = {
  provider: 'local',
  options: {
    translations: {
      button: { buttonText: '搜索', buttonAriaLabel: '搜索文章' },
      modal: {
        displayDetails: '显示详细内容',
        resetButtonTitle: '清空搜索',
        backButtonTitle: '关闭搜索',
        noResultsText: '未找到相关结果',
        footer: {
          selectText: '选择', selectKeyAriaLabel: '回车',
          navigateText: '切换', navigateUpKeyAriaLabel: '向上', navigateDownKeyAriaLabel: '向下',
          closeText: '关闭', closeKeyAriaLabel: '退出'
        }
      }
    },
    miniSearch: {
      options: {
        // VitePress serializes this function for the browser. Keep it self-contained.
        tokenize: (text: string) => {
          const words = text.match(/\p{Script=Han}+|[a-zA-Z0-9_]+/gu) ?? []
          return words.flatMap(word => {
            if (!/\p{Script=Han}/u.test(word) || word.length < 2) return [word]
            const chars = Array.from(word)
            return chars.slice(1).map((char, i) => chars[i] + char)
          })
        }
      },
      searchOptions: { combineWith: 'AND', fuzzy: false, prefix: true }
    }
  }
} satisfies DefaultTheme.Config['search']
