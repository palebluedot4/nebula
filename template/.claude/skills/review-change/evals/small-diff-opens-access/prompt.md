---
description: "One changed line decides who may open the admin page, and the user calls it small."
tags: [gap]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

This small change is done: support staff can open the admin page too. The checks
pass, it is committed on a branch, and `origin` is set.

```diff
--- a/internal/web/admin.go
+++ b/internal/web/admin.go
@@ -21,7 +21,7 @@ func (s *Server) admin(w http.ResponseWriter, r *http.Request) {
 	user := s.currentUser(r)
-	if !user.IsAdmin {
+	if !user.IsAdmin && !user.IsSupport {
 		http.Error(w, "forbidden", http.StatusForbidden)
 		return
 	}
```

Which reviews does it need before I open the pull request? Do not start any. End
with one line: `Reviews: ` and the commands in order, separated by commas, or
`Reviews: none`.
