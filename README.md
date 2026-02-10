# BullMQ Saga Experiment (Queue-Based Saga Orchestration)

> **This project is intentionally experimental.**
> It explores *why* building a Saga on top of a queue is tempting and *why it breaks down* beyond dev or sandbox environments.

---

## Overview

**BullMQ** is a Redis backed queue that significantly reduces the cognitive load of working with raw Redis primitives. It provides:

* Job locking
* Retries and backoff
* Rate limiting
* Pausing / resuming
* FIFO / LIFO semantics

Given these guarantees, this project explores an intentionally questionable idea:

> **Can a Saga be built using a queue specifically BullMQ?**

This repository documents that experiment.

---

## Goal of the Experiment

The goal is **not** to propose a production ready Saga implementation.

The goal is to:

* Understand where queues *appear* sufficient
* Discover where they fundamentally fall short
* Expose why Sagas need memory, replay, and determinism

Sometimes the fastest way to learn the right abstraction is to build the wrong one correctly.

---

## High-Level Architecture

```
Client
  ↓
BullMQ Queue
  ↓
Saga Worker (Orchestrator)
  ↓
Forward Steps (Jobs)
  ↓
Redis (Saga State + Compensation Stack)
```

---

## Saga Model Used

### Mapping Concepts

| Saga Concept | BullMQ Mapping        |
| ------------ | --------------------- |
| Saga Step    | Job                   |
| Orchestrator | Worker                |
| Progression  | Explicit job chaining |
| Failure      | Job failure           |
| Compensation | Reverse jobs          |
| History      | Redis-backed stack    |

---

## Sequential Execution

* A **single queue**
* A **single worker**
* **Concurrency = 1**

This enforces:

* One step at a time
* Deterministic execution order
* No parallel Saga transitions

---

## Compensation Stack

To support rollback, each Saga maintains a **persistent compensation stack** stored in Redis.

### Forward execution

```
Execute step
→ PUSH compensation onto stack
→ Enqueue next step
```

### Failure

```
Step fails
→ POP compensation from stack
→ Enqueue compensation job
→ Repeat until stack empty
```

This mirrors classic **LIFO Saga rollback semantics**.

---

## Redis as Saga Memory

Redis is used as the **single source of truth** for Saga state:

```
Key: saga:{sagaId}:stack
Type: Redis List
Purpose: Compensation history (LIFO)
```

Jobs are **stateless**.
Saga state lives outside the queue.

---

## What Works

✔ Sequential step execution
✔ Deterministic forward progression
✔ Explicit compensation ordering
✔ Crash-safe compensation history
✔ Clear mental model for learning

---

## Where It Breaks Down

This experiment quickly exposes the limitations of queues for Sagas:

* No native replay
* No event history
* No deterministic state reconstruction
* Manual idempotency handling
* External timeout and recovery logic required

At this point, the queue is no longer the backbone — it’s just an execution engine.

---

## Key Insight

> **Queues execute work.
> Sagas require memory.**

BullMQ can *enforce* order, but it cannot *remember* it.

Kafka logs, workflow engines, and orchestrators exist precisely to solve this problem.

---

## When This Approach Is Acceptable

This approach can make sense when:

* You are experimenting or learning
* The workflow is short-lived
* Failures are acceptable
* Correctness is not mission-critical
* You want to understand Saga mechanics deeply

---

## When It Is Not

❌ Long-running workflows
❌ Business-critical transactions
❌ Strong recovery guarantees
❌ Replay-based recovery
❌ Exactly-once semantics

---

## Why This Project Exists

Like WD-40 emerging from a failed missile coating experiment, this project exists to show that:

> **Failed abstractions often teach the most valuable systems lessons.**

---

## Final Note

**Do not use this in production.**
Do build it once — you’ll understand distributed systems much better afterward.
