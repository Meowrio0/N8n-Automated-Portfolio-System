FROM n8nio/n8n:latest

# 步骤 2: 切换到 root (超级管理员) 用户，这样我们才有权限安装软件
USER root

# 步骤 3: 执行安装命令
# RUN 指令会在构建镜像时执行 shell 命令
# 我们使用 apk (Alpine Linux 的包管理器) 来安装
RUN apk update && \
    apk add --no-cache \
    pandoc \
    font-noto-cjk \
    texlive-xetex
# --no-cache: 安装后不保留缓存，让镜像更小
# pandoc: 我们需要的主要转换工具
# font-noto-cjk: 思源黑体，用于完美显示繁体中文
# texlive-xetex: 一个强大的 LaTeX 引擎，用于生成高质量的 PDF

# 步骤 4: 创建 uploads 目录并设置权限（修复权限错误）
RUN mkdir -p /home/node/uploads && \
    chown -R node:node /home/node/uploads && \
    chmod -R 755 /home/node/uploads

# 步骤 5: 安装完成后，切换回普通用户 node，这是 n8n 正常运行需要的用户，更安全
USER node
