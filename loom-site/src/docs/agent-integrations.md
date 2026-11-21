# Connect agents through APIs and MCP

Loom coordinates your agent application. Your application owns model-provider connections, credentials, and tool access; Loom owns workflow state, admission, approvals, and retained execution evidence.

## Model execution

Implement a registered operation that calls your agent service or model provider through its supported API, using credentials managed by your application. Return a bounded, correlated result under Loom's operation contract.

For a shared service, use independent workers and the [authenticated HTTP API](/docs/http-api/). For an embedded application, use the [Elixir SDK](/docs/sdk/).

These are host integration points. Loom does not provide a preconfigured OpenAI or Anthropic API connector simply because a provider's CLI exists in its test infrastructure.

## Tools through MCP

MCP lets an agent discover and call authorized Loom tools. It is a tool protocol; it does not replace the model provider's inference API or its authentication and billing agreement.

The current Loom MCP adapter exposes the platform catalogue over **stdio**. It calls the authenticated Loom service for API tools. It does not currently expose a remote HTTP MCP transport.

Configure the adapter in your agent application's MCP client, with a scoped Loom credential and an explicit tool allowlist. See [MCP host configuration](/docs/tools/#host-configuration) and [protocol bounds](/docs/tools/#protocol-and-bounds).

Starting Loom's MCP adapter as a local process is different from using a local coding-provider CLI as your model backend.

## Coding-agent contract

For Loom Code, implement `Loom.Code.Agent`. The callback receives the stage (`:plan`, `:code`, or `:review`), trusted worktree context, objective, and prior evidence.

```elixir
defmodule MyApp.CodingAgent do
  @behaviour Loom.Code.Agent

  @impl true
  def execute(stage, request, options) do
    # Your implementation calls your API-backed agent service.
    MyApp.AgentService.execute(stage, request, options)
  end
end
```

`MyApp.AgentService` is application code you implement, not a bundled Loom module. It handles the provider API, authentication, tools, and the workspace access required by that stage.

Configure your coding host with your module:

```elixir
agent: %{module: MyApp.CodingAgent, options: %{}}
```

This fragment belongs inside the host's `coding` configuration. The host also supplies PostgreSQL, authorization policy, repository aliases, validation commands, workspace storage, and a persistent receipt key. See the [host configuration contract](/docs/code-reference/#use-from-an-elixir-host), substituting your API-backed agent module for any internal testing adapter shown there.

### Stage results

| Stage | Success result |
| --- | --- |
| Plan | `{:ok, %{"plan" => text}}`, with a bounded plan of at most 1024 bytes |
| Code | `{:ok, json_map}` describing the completed work |
| Review | `{:ok, %{"approved" => boolean, "feedback" => text}}`, with feedback of at most 1024 bytes |

Review inspects the candidate and validation evidence without editing files. Keep generated work in the supplied worktree. The workflow owns subsequent candidate creation and approval-gated local publication.

## Failures and recovery

An API failure can occur after a model call was billed or a tool changed external state. Preserve the original attempt and evidence. Do not add hidden provider retries unless your host has an explicit, bounded idempotency contract.

Return `{:error, reason}` when the stage cannot establish a valid result. Uncertain coding work can suspend for inspection and explicit recovery. See [effects and uncertainty](/docs/concepts/#effects-and-uncertainty).

## Integration boundaries

- Model-provider credentials and commercial access belong to your application.
- MCP permissions and tool credentials are separate from model-provider authentication.
- Git worktrees isolate Git work, not filesystem or network access; your deployment supplies the execution boundary.
- Local provider CLI adapters in the repository are internal test infrastructure, not the product integration path.

Continue with the [server integration](/docs/server/), [client and worker reference](/docs/client/), or [embedding guide](/docs/embedding/).


## Inspect a coding candidate

Loom Code exposes the recorded Git diff, candidate commit, review outcome, and validation evidence through the dashboard inspection contract. The host supplies repository access to `Loom.Code.Inspection.fetch/4`.

This local sample adds case-insensitive search. Its first implementation fails a whitespace test; a bounded repair passes all five search tests and a diff check. The screenshot shows the resulting candidate awaiting human approval. The agent is deterministic and makes no provider calls.

<!-- capture:code-candidate -->

[Inspect the repair trace and before/after checks](/docs/coding-workflows/#timeline-instrumentation).
