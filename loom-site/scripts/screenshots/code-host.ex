defmodule DashboardHost.CodeShowcase.Policy do
  def authorize(_, _, _, _), do: :allow
end

defmodule DashboardHost.CodeShowcase.Redactor do
  def redact(record, _), do: {:ok, record}
end

defmodule DashboardHost.CodeShowcase.Agent do
  @behaviour Loom.Code.Agent
  def execute(:plan, _request, options) do
    {:ok, model} = Loom.Span.start(options, :model, "Planning agent · demo")
    Process.sleep(400)
    {:ok, tool} = Loom.Span.start(options, :tool, "Inspect search contract", parent: model)
    Process.sleep(700)
    Loom.Span.finish(options, tool)
    Loom.Span.finish(options, model)
    {:ok, %{"plan" => "Normalize the search query and document titles. Preserve source ordering and return all documents for an empty query. Validate case, whitespace, and missing matches."}}
  end
  def execute(:code, request, options) do
    repair = Map.has_key?(request.state, "feedback")
    {:ok, model} = Loom.Span.start(options, :model, if(repair, do: "Repair agent · demo", else: "Implementation agent · demo"))
    {:ok, read} = Loom.Span.start(options, :tool, "Read search.py", parent: model)
    File.read!(Path.join(request.worktree, "search.py"))
    Process.sleep(600)
    Loom.Span.finish(options, read)
    {:ok, edit} = Loom.Span.start(options, :tool, "Update query matching", parent: model)
    implementation = if repair, do: """
    def search_documents(documents, query):
        # Match document titles without case or surrounding-whitespace differences.
        normalized = query.strip().casefold()
        return [
            document for document in documents
            if normalized in document["title"].casefold()
        ]
    """, else: """
    def search_documents(documents, query):
        # Match document titles without case or surrounding-whitespace differences.
        normalized = query.casefold()
        return [
            document for document in documents
            if normalized in document["title"].casefold()
        ]
    """
    File.write!(Path.join(request.worktree, "search.py"), implementation)
    Process.sleep(if(repair, do: 1500, else: 2200))
    Loom.Span.finish(options, edit)
    Loom.Span.finish(options, model)
    {:ok, %{}}
  end
  def execute(:review, request, options) do
    {:ok, model} = Loom.Span.start(options, :model, "Review agent · demo")
    Process.sleep(1200)
    Loom.Span.finish(options, model)
    passed = request.state["validation"]["passed"]
    {:ok, %{"approved" => passed, "feedback" => if(passed, do: "Case-insensitive matching and surrounding whitespace are covered. Empty queries retain every document; source order is preserved. Ready for human approval.", else: "Case matching passes, but surrounding whitespace still fails. Trim the query before matching and rerun the checks.")}}
  end
end

defmodule DashboardHost.CodeShowcase.Access do
  @behaviour Loom.Dashboard
  def context, do: %{schema_version: 1, scope: %{application: "atlas", tenant: "demo", resource: "atlas-api"}, actor: %{id: "demo-reviewer", authority_ref: "local-demo"}}
  def repositories, do: %{"atlas-api" => %{path: "/tmp/loom-code-showcase/repository"}}
  def resolve(%{"demo_user" => "operator"}), do: {:ok, %{instance: DashboardHost.CodeShowcase, context: context(), title: "Atlas API"}}
  def resolve(_), do: {:error, :forbidden}
  def attempt_inspection(access, target), do: Loom.Code.Inspection.fetch(access.instance, access.context, target, repositories())
  # This screenshot host exposes inspection only. Decisions require a real host authority.
  def actions(_, _), do: []
end
