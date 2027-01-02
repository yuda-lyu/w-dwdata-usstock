import rollupFiles from 'w-package-tools/src/rollupFiles.mjs'
import getFiles from 'w-package-tools/src/getFiles.mjs'


let fdSrc = './src'
let fdTar = './dist'


rollupFiles({
    fns: 'WDwdataUsstock.mjs',
    fdSrc,
    fdTar,
    // nameDistType: 'kebabCase',
    hookNameDist: () => {
        return 'w-dwdata-usstock'
    },
    globals: {
        'path': 'path',
        'fs': 'fs',
        'zlib': 'zlib',
        'crypto': 'crypto',
    },
    external: [
        'path',
        'fs',
        'zlib',
        'crypto',
    ],
})
