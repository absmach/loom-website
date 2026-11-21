"1" = System.fetch_env!("LOOM_SCREENSHOT_FIXTURE")
File.mkdir_p!("/tmp/loom-platform-capture")
File.write!("/tmp/loom-platform-capture/source-reports.json", Jason.encode!([
  %{title: "Agent reliability interviews", finding: "Recover interrupted work without repeating effects."},
  %{title: "Workflow review notes", finding: "Bind approval to the exact candidate."},
  %{title: "Operations feedback", finding: "Keep model and tool evidence with each attempt."}
]))
entry = %{module: DashboardHost.PlatformShowcase.Operation, options: %{}, effect: :read_only}
{:ok, _} = Loom.start_link(id: "platform-showcase", name: DashboardHost.PlatformShowcase,
  storage: DashboardHost.Storage.backend(), authorization: %{module: DashboardHost.PlatformShowcase.Policy, options: %{}},
  activity: %{module: DashboardHost.PlatformShowcase.Redactor, options: %{}},
  operations: %{{"sample.research", "1"} => entry, {"sample.analyze", "1"} => entry, {"sample.synthesize", "1"} => entry})
workflow = Loom.Workflow.new("Prepare the weekly research brief", definition_version: "1", policy_version: "1", limits: %{max_steps: 8, max_attempts: 2, max_duration_ms: 3_600_000, max_output_bytes: 4096, max_cost_microunits: 0})
  |> Loom.Workflow.operation("Research", "sample.research", "1")
  |> Loom.Workflow.operation("Analyze", "sample.analyze", "1")
  |> Loom.Workflow.operation("Synthesize", "sample.synthesize", "1", dependencies: ["Research", "Analyze"])
  |> Loom.Workflow.gate("Approve", "editorial-review", dependencies: ["Synthesize"])
command = Loom.Workflow.submission(workflow, "weekly-brief", "weekly-brief", %{})
{:ok, %{workflow_id: id}} = Loom.submit(DashboardHost.PlatformShowcase, DashboardHost.PlatformShowcase.Access.context(), command)
{:ok, _} = Loom.Testing.await_status(DashboardHost.PlatformShowcase, DashboardHost.PlatformShowcase.Access.context(), id, :waiting_for_approval, timeout: 90_000)
IO.puts("PLATFORM_WORKFLOW_ID=" <> id)
IO.puts("PLATFORM_SCREENSHOT_READY")
Process.sleep(:infinity)
