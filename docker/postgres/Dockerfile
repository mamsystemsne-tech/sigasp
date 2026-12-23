FROM postgres:16.16-alpine3.24@sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d

USER root
RUN apk add --no-cache \
  'busybox=1.37.0-r35' \
  'busybox-binsh=1.37.0-r35' \
  'krb5-libs=1.22.5-r0' \
  'openssl=3.5.10-r0' \
  'libxml2=2.13.9-r5' \
  && rm -f /usr/local/bin/gosu /usr/local/bin/su-exec

USER postgres
