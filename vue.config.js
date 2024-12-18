module.exports = {
    devServer: {
        disableHostCheck: true,
        proxy: {
            '/app': {
                target: 'https://olkll1wkwt4x.ngrok.xiaomiqiu123.top',
                changeOrigin: true,
                secure: false,
                ws: false,
                pathRewrite: {
                    '^/app': ''
                }
            }
        }
    }
}