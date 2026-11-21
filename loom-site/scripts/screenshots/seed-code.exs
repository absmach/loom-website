"1" = System.fetch_env!("LOOM_SCREENSHOT_FIXTURE")
root = "/tmp/loom-code-showcase"
repo = Path.join(root, "repository")
File.mkdir_p!(repo)
unless File.exists?(Path.join(repo, ".git")) do
for args <- [["init", "-b", "main"], ["config", "user.name", "Loom demo"], ["config", "user.email", "demo@localhost"]] do
  {_, 0} = System.cmd("git", args, cd: repo)
end
File.write!(Path.join(repo, "search.py"), """
def search_documents(documents, query):
    return [document for document in documents if query in document["title"]]
""")
File.write!(Path.join(repo, "test_search.py"), """
import unittest
from search import search_documents

class SearchContract(unittest.TestCase):
    documents = [{"title": "Agent orchestration"}, {"title": "API authentication"}, {"title": "Agent tools"}]
    def test_case_insensitive(self):
        self.assertEqual(len(search_documents(self.documents, "AGENT")), 2)
    def test_surrounding_whitespace(self):
        self.assertEqual(len(search_documents(self.documents, "  agent  ")), 2)
    def test_empty_query(self):
        self.assertEqual(search_documents(self.documents, ""), self.documents)
    def test_missing_match(self):
        self.assertEqual(search_documents(self.documents, "billing"), [])
    def test_source_order(self):
        self.assertEqual(search_documents(self.documents, "agent"), [self.documents[0], self.documents[2]])

if __name__ == "__main__":
    unittest.main()
""")
File.write!(Path.join(repo, ".gitignore"), "__pycache__/\n")
for args <- [["add", "."], ["commit", "-m", "Add document search contract"]] do
 {_, 0} = System.cmd("git", args, cd: repo)
end
end
{:ok, _} = Loom.Code.start_link(
 id: "loom-code-showcase-v2", name: DashboardHost.CodeShowcase,
 storage: DashboardHost.Storage.backend(),
 authorization: %{module: DashboardHost.CodeShowcase.Policy, options: %{}},
 activity: %{module: DashboardHost.CodeShowcase.Redactor, options: %{}},
 coding: %{repositories: %{"atlas-api" => %{path: repo, checks: [{"python3", ["-m", "unittest", "-v", "test_search.py"]}, {"git", ["diff", "--check"]}]}},
 workspace_root: Path.join(root, "worktrees"), timeout_ms: 30_000,
 agent: %{module: DashboardHost.CodeShowcase.Agent, options: %{}}}
)
{:ok, %{workflow_id: id}} = Loom.Code.submit(DashboardHost.CodeShowcase, DashboardHost.CodeShowcase.Access.context(), "add-case-insensitive-search-v2", "atlas-api", "Add case-insensitive document search with whitespace normalization, empty-query handling, and stable ordering.", max_rounds: 2)
{:ok, _} = Loom.Testing.await_status(DashboardHost.CodeShowcase, DashboardHost.CodeShowcase.Access.context(), id, :waiting_for_approval, timeout: 90_000)
IO.puts("CODE_WORKFLOW_ID=" <> id)
IO.puts("CODE_SCREENSHOT_READY")

Process.sleep(:infinity)
