const REPOSITORY_URL = 'https://github.com/KUNszg/kbot';
const MAX_COMMENT_LENGTH = 350;

interface GithubUser {
  login: string;
}

/** The parts of GitHub webhook payloads used in chat messages. Fields depend on the event. */
export interface GithubPayload {
  action?: string;
  ref?: string;
  ref_type?: string;
  number?: number;
  sender?: GithubUser;
  commits?: unknown[];
  head_commit?: { id: string; message: string; modified?: string[] } | null;
  comment?: { body: string; line: number | null; url: string };
  repository?: { stargazers_count: number };
  forkee?: { full_name: string };
  alert?: { affected_package_name: string; severity: string; fixed_in?: string };
  pull_request?: {
    title: string;
    html_url: string;
    merged?: boolean;
    closed_at?: string;
    user: GithubUser;
  };
  issue?: {
    number: number;
    title: string;
    html_url: string;
    closed_at?: string;
    user: GithubUser;
  };
}

const formatDate = (date?: string) =>
  (date ?? new Date().toISOString()).replace(/\.\d+/, '').replace(/[TZ]/g, ' ').trim();

const getFileName = (filePath: string) =>
  filePath
    .split('/')
    .pop()!
    .replace(/(?<=.)\.[^.]*$/, '');

/** Builds the chat message for a GitHub event, or returns null when it should not be announced. */
export function getGithubWebhookMessage(event: string, data: GithubPayload): string | null {
  const { action, sender, issue, pull_request: pullRequest } = data;

  switch (event) {
    case 'push': {
      const commit = data.head_commit;
      if (!commit) return null; // deleted branch

      const sha = commit.id.slice(0, 7);
      const files = (commit.modified ?? []).map(getFileName).join(', ');
      const commitCount = data.commits?.length ?? 1;
      const title =
        commitCount > 1
          ? `⬆ New push ${sha} with ${commitCount} commits in ksyncbot's repository`
          : `⬆ New commit ${sha} in ksyncbot's repository`;
      return `[github webhook] ${title} #⃣ "${commit.message}" 🔄 changes in: ${files}`;
    }

    case 'create':
    case 'delete': {
      const change = event === 'create' ? 'created' : 'deleted';
      if (data.ref_type === 'branch') {
        return `[github webhook] Branch "${data.ref}" has been ${change} in ksyncbot's repository`;
      }
      if (data.ref_type === 'tag') {
        return `[github webhook] Tag "${data.ref}" has been ${change} in ksyncbot's repository`;
      }
      return null;
    }

    case 'commit_comment':
      if (action !== 'created' || !data.comment) return null;
      return `[github webhook] A commit comment has been created at line ${data.comment.line} ▶ "${data.comment.body.slice(0, MAX_COMMENT_LENGTH)}" ${data.comment.url}`;

    case 'star':
      if (action !== 'created') return null;
      return `[github webhook] ${sender?.login} just starred the ksyncbot repository for the total of ${data.repository?.stargazers_count} stars PogChamp <3 ${REPOSITORY_URL}`;

    case 'fork':
      return `[github webhook] ${sender?.login} just forked the repo PogChamp ! ${REPOSITORY_URL} ➡ https://github.com/${data.forkee?.full_name}`;

    case 'repository_vulnerability_alert': {
      if (!data.alert) return null;
      const subject = `[github vulnerability alert] Vulnerability from ${data.alert.affected_package_name} package with ${data.alert.severity} severity has been`;
      if (action === 'create') return `${subject} detected in ${REPOSITORY_URL}`;
      if (action === 'dismiss') return `${subject} dismissed in ${REPOSITORY_URL}`;
      if (action === 'resolve') {
        return `${subject} fixed and resolved to version ${data.alert.fixed_in} in ${REPOSITORY_URL}`;
      }
      return null;
    }

    case 'pull_request':
      if (!pullRequest) return null;
      if (action === 'opened') {
        return `[github webhook] ⬇ New pull request #${data.number} "${pullRequest.title}" 📂 opened by ${pullRequest.user.login} ${pullRequest.html_url}`;
      }
      if (action === 'closed') {
        const result = pullRequest.merged ? 'and merged' : 'without merging';
        return `[github webhook] ✅ pull request #${data.number} has been closed ${result} by ${sender?.login} at ${formatDate(pullRequest.closed_at)} ${pullRequest.html_url}`;
      }
      return null;

    case 'issues':
      if (!issue) return null;
      if (action === 'opened') {
        return `[github webhook] ✅ New issue created #${issue.number} "${issue.title}" by ${issue.user.login} ${issue.html_url}`;
      }
      if (action === 'closed') {
        return `[github webhook] ⛔ issue #${issue.number} has been closed by ${sender?.login} at ${formatDate(issue.closed_at)} ${issue.html_url}`;
      }
      if (action === 'deleted') {
        return `[github webhook] ❌ issue #${issue.number} has been deleted by ${sender?.login} at ${formatDate()}`;
      }
      return null;

    default:
      return null;
  }
}
