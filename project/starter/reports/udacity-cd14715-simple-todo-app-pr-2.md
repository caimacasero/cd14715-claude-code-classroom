# 🔍 Code Review Report

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | 15/100 |
| **Files Reviewed** | 1 |
| **Critical Issues** | 3 |
| **High Priority Tests** | 12 |
| **Refactoring Opportunities** | 6 |

## 🎯 Top Recommendations

1. 🚨 **Security**: Three SQL injection vulnerabilities in searchTodos(), searchTodosByStatus(), and getTodosByUser(). Rewrite all to use parameterized queries.
   - Files: src/todo.ts

2. 🚨 **Testing**: Zero test coverage for three new functions. Add comprehensive tests covering positive paths, negative paths, SQL injection attempts, edge cases, and error handling.
   - Files: src/todo.ts

3. ⚠️ **Type Safety**: Type mismatch in searchTodosByStatus(): string parameter expects boolean. Change to boolean type.
   - Files: src/todo.ts

4. ⚠️ **Input Validation**: Missing input validation on all three functions. Add checks for null, empty, length constraints.
   - Files: src/todo.ts

5. ⚠️ **Error Handling**: No error handling in async functions. Add try-catch blocks for database errors.
   - Files: src/todo.ts

## 📁 File Details

### 📄 `src/todo.ts`

**Quality Score:** 15/100 | **Coverage:** ~0%

#### Issues (8)
  - Line 120: `critical` SQL injection vulnerability in searchTodos() via template literal. User-provided keyword directly interpolated into SQL LIKE clause.
  - Line 131: `critical` SQL injection in searchTodosByStatus() via string concatenation. User input concatenated without validation or quotes.
  - Line 141: `critical` SQL injection in getTodosByUser() via template literal. userId directly interpolated into JOIN query.

  *...and 5 more*

#### Test Gaps (12)
  - `searchTodos()` (critical priority)
  - `searchTodos() - empty keyword` (critical priority)

  *...and 10 more*

#### Refactoring Opportunities (6)
  - **pattern-improvement**: SQL injection via template literal interpolation
  - **pattern-improvement**: SQL injection via string concatenation with type mismatch

  *...and 4 more*

---

*Generated at 2026-12-01T00:00:00Z • Duration: 45ms*
