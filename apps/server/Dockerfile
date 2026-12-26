FROM alpine:3.24 AS download
COPY scripts/get-pocketbase.sh /
RUN sh /get-pocketbase.sh /out

FROM alpine:3.24
COPY --from=download /out/pocketbase /pb/pocketbase
COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks

# Mount a volume here. It has the database and the photos.
VOLUME /pb/pb_data
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:8090/api/health

# Migrations come only from this repository, so a change in the admin page must not write one.
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8090", "--automigrate=false", "--hooksWatch=false"]
