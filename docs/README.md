# Training Course & Enrollment Management System — Tài liệu Dự án

Hệ thống quản lý khóa học, mở lớp theo kỳ, xếp lịch, phân công giảng viên, đăng ký học, điểm danh, nhập kết quả, xác nhận hoàn thành lớp và thống kê đào tạo.

Tài liệu dự án được tổ chức theo quy trình **Matt Pocock (`grill-with-docs` → `to-spec` → `to-tickets`)** và cấu hình tại [AGENTS.md](../AGENTS.md).

## Cấu trúc tài liệu chuẩn

| Giai đoạn | Vị trí | Nội dung |
| --- | --- | --- |
| **Domain Modeling (`/grill-with-docs`)** | [GLOSSARY.md](../GLOSSARY.md) | Từ điển thuật ngữ domain chuẩn (single-context, không chứa chi tiết cài đặt). |
| **Domain Modeling (`/grill-with-docs`)** | [docs/adr/](./adr/) | Các Architecture Decision Records ngắn gọn cho các quyết định khó đảo ngược. |
| **Specification (`/to-spec`)** | [.scratch/training-management-mvp/spec.md](../.scratch/training-management-mvp/spec.md) | Đặc tả đầy đủ (Problem Statement, Solution, User Stories, Implementation Decisions, Testing Decisions, Out of Scope, Further Notes). |
| **Vertical Tickets (`/to-tickets`)** | [.scratch/training-management-mvp/issues/](../.scratch/training-management-mvp/issues/) | 10 ticket dạng tracer-bullet vertical slice (1 file/ticket, đánh số `01–10`, khai báo rõ `Blocked by` và `Status: ready-for-agent`). |
| **Agent Conventions** | [docs/agents/](./agents/) | Quy ước [domain.md](./agents/domain.md), [issue-tracker.md](./agents/issue-tracker.md), [triage-labels.md](./agents/triage-labels.md). |

## Danh sách ADR

1. [0001-monorepo-spring-boot-react-postgres.md](./adr/0001-monorepo-spring-boot-react-postgres.md)
2. [0002-pessimistic-lock-and-partial-unique-index-for-enrollment.md](./adr/0002-pessimistic-lock-and-partial-unique-index-for-enrollment.md)
3. [0003-admin-managed-accounts-and-no-waitlist.md](./adr/0003-admin-managed-accounts-and-no-waitlist.md)
4. [0004-hard-block-schedule-conflicts.md](./adr/0004-hard-block-schedule-conflicts.md)
5. [0005-immutable-completed-class-and-snapshot-evaluation.md](./adr/0005-immutable-completed-class-and-snapshot-evaluation.md)

## Frontier triển khai (Tickets)

Mỗi ticket cắt xuyên suốt các tầng (schema, API, UI, tests) và có thể triển khai ngay khi toàn bộ blocker hoàn tất:

- `01` — Auth, Demo Seed, and Application Shell *(can start immediately)*
- `02` — Admin User Account Management *(blocked by 01)*
- `03` — Course Catalog and Completion Rules *(blocked by 01)*
- `04` — Instructor and Student Profiles *(blocked by 02, 03)*
- `05` — Class Offering Lifecycle and Instructor Assignment *(blocked by 04)*
- `06` — Session Scheduling and Schedule Conflict Blocking *(blocked by 05)*
- `07` — Student Enrollment, Capacity Lock, and Cancellation *(blocked by 06)*
- `08` — Instructor Roster and Session Attendance *(blocked by 07)*
- `09` — Assessment Results and Class Completion *(blocked by 08)*
- `10` — Training Analytics Dashboard and Manager Audit *(blocked by 09)*
