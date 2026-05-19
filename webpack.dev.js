const { merge } = require('webpack-merge')
const base = require('./webpack.config.js')

module.exports = merge(base, {
  mode: 'development',
  devtool: 'eval-cheap-module-source-map',
  devServer: {
    port: 8080,
    hot: true,
    historyApiFallback: true,
    open: false,
    client: {
      overlay: { warnings: false, errors: true },
    },
  },
  optimization: {
    runtimeChunk: 'single',
  },
})
