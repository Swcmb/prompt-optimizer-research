# Cross-reference: external-proxy-project (public project, protocol constants only)

- `proxy_impl.py` line 323: `UPSTREAM = "https://service-b.example"`
- `proxy_impl.py` line 324: `CHAT_PATH = "/v2/chat/completions"`
- `provider_impl.py` line 55: `EP_CHAT = "/api/v2/chat/completions"` (CodeArts backend, separate upstream)
- Client-facing routes implemented by the hub: `/v1/chat/completions`, `/v1/messages`, `/v1/responses` (README line 237).

Matching constants inside Product B snapshot-B:

- main/server.js byte 3774644: `qR=`/v2/chat/completions`` and `JR=`https://api.product-b.example/v2/chat/completions``
- cli/dist/desktop-cli.mjs byte 3923435: `resolveModelBaseURL` returns `${endpoint}/v2`, then the compatible chat-completions client appends `/chat/completions`.
- cli/dist/desktop-cli.mjs byte 9985259: CN SaaS origins

```
CN_SAAS_CORE_API_PRIMARY_ORIGIN="https://product-b.example"
CN_SAAS_CORE_API_ALTERNATE_ORIGIN="https://api.product-b.example"
CN_SAAS_CORE_API_BACKUP_ORIGIN="https://backup.product-b.example"
```

So the hub's `/v2/chat/completions` constant is consistent with the client's upstream chat path. The hub does not implement the local `POST /api/v1/llm/completions` sidecar route; that route exists only inside the Product B CLI sidecar.
