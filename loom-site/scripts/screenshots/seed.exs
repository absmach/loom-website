# Run only in a fresh, disposable screenshot host. No provider calls are made.
"1" = System.fetch_env!("LOOM_SCREENSHOT_FIXTURE")
{:ok, %{workflows: []}} = Loom.list(DashboardHost.Loom, DashboardHost.Demo.context(), limit: 1)

for {title, mode, delay} <- [
  {"Release notes · API v2.4", "complete", 1200},
  {"Knowledge base · API authentication", "complete", 2100},
  {"Customer research · Onboarding friction", "complete", 3000},
  {"Product brief · Agent workspace", "wait", 4500},
  {"Integration guide · Webhook delivery", "complete", 2500},
  {"Support analysis · Weekly themes", "complete", 1500},
  {"Launch copy · Workflow approvals", "wait", 3500},
  {"Knowledge base · Usage limits", "fail", 1800},
  {"Release review · November update", "reject", 1600},
  {"Research synthesis · Agent reliability", "stream", 7500}
] do
  id = DashboardHost.Demo.launch(title, mode, delay)
  %{title: title, mode: mode, id: id}
end


base = DashboardHost.Demo.definition("Research brief · Agent reliability", "wait", :suspend)
[draft, review, gate] = base.steps
steps = [
  %{draft | id: "collect_sources"},
  %{draft | id: "extract_findings"},
  %{draft | dependencies: ["collect_sources", "extract_findings"]},
  review,
  %{review | id: "check_claims"},
  %{gate | dependencies: ["review", "check_claims"]}
]
definition = %{base | steps: steps}
command = Loom.Workflow.submission(definition, "docs-research-brief", "docs-research-brief", %{"title" => "Research brief · Agent reliability", "mode" => "wait", "delay_ms" => 2400})
{:ok, %{workflow_id: id}} = Loom.submit(DashboardHost.Loom, DashboardHost.Demo.context(), command)
{:ok, _} = Loom.Testing.await_status(DashboardHost.Loom, DashboardHost.Demo.context(), id, :waiting_for_approval, timeout: 90_000)
IO.puts("SCREENSHOT_FIXTURE_READY")
