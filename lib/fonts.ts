/**
 * Local Font Configuration
 * 
 * This setup uses system fonts by default (no downloads needed).
 * To use custom font files, uncomment the localFont imports and
 * place font files in public/fonts/ directory.
 */

// Option 1: System fonts only (current - works immediately)
export const fontSans = {
  variable: '--font-sans',
  className: 'font-sans',
}

export const fontMono = {
  variable: '--font-mono',
  className: 'font-mono',
}

// Option 2: Custom local fonts (uncomment when you have font files)
// import localFont from 'next/font/local'
//
// export const fontSans = localFont({
//   src: [
//     {
//       path: '../public/fonts/Inter-Regular.woff2',
//       weight: '400',
//       style: 'normal',
//     },
//     {
//       path: '../public/fonts/Inter-Medium.woff2',
//       weight: '500',
//       style: 'normal',
//     },
//     {
//       path: '../public/fonts/Inter-SemiBold.woff2',
//       weight: '600',
//       style: 'normal',
//     },
//     {
//       path: '../public/fonts/Inter-Bold.woff2',
//       weight: '700',
//       style: 'normal',
//     },
//   ],
//   variable: '--font-sans',
//   fallback: [
//     '-apple-system',
//     'BlinkMacSystemFont',
//     'Segoe UI',
//     'Roboto',
//     'Oxygen',
//     'Ubuntu',
//     'Cantarell',
//     'Fira Sans',
//     'Droid Sans',
//     'Helvetica Neue',
//     'sans-serif',
//   ],
//   display: 'swap',
// })
//
// export const fontMono = localFont({
//   src: [
//     {
//       path: '../public/fonts/JetBrainsMono-Regular.woff2',
//       weight: '400',
//       style: 'normal',
//     },
//     {
//       path: '../public/fonts/JetBrainsMono-Medium.woff2',
//       weight: '500',
//       style: 'normal',
//     },
//     {
//       path: '../public/fonts/JetBrainsMono-Bold.woff2',
//       weight: '700',
//       style: 'normal',
//     },
//   ],
//   variable: '--font-mono',
//   fallback: [
//     'ui-monospace',
//     'SFMono-Regular',
//     'Menlo',
//     'Monaco',
//     'Consolas',
//     'Liberation Mono',
//     'Courier New',
//     'monospace',
//   ],
//   display: 'swap',
// })

