"""Public documentation included in the local website."""
GROUPS = [
    ('Start here', [
        ('getting-started', 'Quickstart', 'docs/getting-started.md'),
        ('concepts', 'Core concepts', 'docs/concepts.md'),
        ('dashboard', 'Dashboard & timeline', 'docs/dashboard.md'),
        ('handbook', 'Illustrated handbook', 'docs/user/guide.md'),
    ]),
    ('Build with Loom', [
        ('agent-integrations', 'APIs & MCP', None),
        ('authoring', 'Author workflows', 'docs/authoring.md'),
        ('execution-primitives', 'Execution primitives', 'docs/execution-primitives.md'),
        ('tools', 'MCP tool reference', 'docs/tools.md'),
        ('embedding', 'Embed the engine', 'docs/embedding.md'),
        ('coding-workflows', 'Coding agents', 'docs/coding-workflows.md'),
        ('runtime-admission', 'Pools & Airlock', 'docs/runtime-admission.md'),
        ('scheduling', 'Scheduling', 'docs/scheduling.md'),
    ]),
    ('Operate', [
        ('configuration', 'Configuration', 'docs/configuration.md'),
        ('operations', 'Operations & recovery', 'docs/operations.md'),
        ('service-operations', 'Service operations', 'docs/service-operations.md'),
        ('storage-lifecycle', 'Storage lifecycle', 'docs/storage-lifecycle.md'),
        ('high-availability', 'High availability', 'docs/high-availability.md'),
        ('troubleshooting', 'Troubleshooting', 'docs/troubleshooting.md'),
    ]),
    ('API & packages', [
        ('sdk', 'Elixir SDK', 'packages/loom_elixir/README.md'),
        ('http-api', 'HTTP API', 'packages/loom_server/API.md'),
        ('server', 'Server', 'packages/loom_server/README.md'),
        ('client', 'Client & workers', 'packages/loom_client/README.md'),
        ('dashboard-integration', 'Dashboard integration', 'packages/loom_dashboard/README.md'),
        ('authoring-reference', 'Authoring reference', 'packages/loom_authoring/README.md'),
        ('airlock', 'Airlock reference', 'packages/loom_airlock/README.md'),
        ('code-reference', 'Loom Code reference', 'packages/loom_code/README.md'),
        ('release', 'v0.1.0 release notes', 'docs/releases/v0.1.0.md'),
    ]),
]
PAGES = [page for _, pages in GROUPS for page in pages]
