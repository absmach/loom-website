defmodule DashboardHost.PlatformShowcase.Policy do
  def authorize(_, _, _, _), do: :allow
end

defmodule DashboardHost.PlatformShowcase.Redactor do
  def redact(record, _), do: {:ok, record}
end

defmodule DashboardHost.PlatformShowcase.Operation do
  @behaviour Loom.Operation
  def execute(envelope, options) do
    output = case envelope.operation do
      "sample.research" ->
        {:ok, model} = Loom.Span.start(options, :model, "Research agent · demo")
        Process.sleep(900)
        {:ok, tool} = Loom.Span.start(options, :tool, "Read source reports", parent: model)
        sources = File.read!("/tmp/loom-platform-capture/source-reports.json") |> Jason.decode!()
        Process.sleep(2200)
        Loom.Span.finish(options, tool)
        Process.sleep(1700)
        Loom.Span.finish(options, model)
        %{"sources" => sources, "summary" => "Teams need predictable recovery and a reviewable history of agent actions."}
      "sample.analyze" ->
        Process.sleep(3100)
        %{"themes" => ["Recovery", "Approval boundaries", "Execution visibility"], "source_count" => 3}
      "sample.synthesize" ->
        Process.sleep(1500)
        %{"brief" => "Prioritize explicit approval boundaries, retained execution evidence, and recoverable agent workflows.", "status" => "Ready for editorial approval"}
    end
    Loom.Operation.result(envelope, :completed, output)
  end
end

defmodule DashboardHost.PlatformShowcase.Access do
  @behaviour Loom.Dashboard
  def context, do: %{schema_version: 1, scope: %{application: "atlas", tenant: "demo", resource: "research"}, actor: %{id: "demo-reviewer", authority_ref: "local-demo"}}
  def resolve(%{"demo_user" => "operator"}), do: {:ok, %{instance: DashboardHost.PlatformShowcase, context: context(), title: "Atlas Research"}}
  def resolve(_), do: {:error, :forbidden}
  def actions(_, _), do: []
end
