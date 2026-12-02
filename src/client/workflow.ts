import type { Message, Step } from "../shared";

const stages = [
  {
    id: "verify_identity",
    name: "Verify identity",
    sub: "Confirm account access",
  },
  {
    id: "get_subscription",
    name: "Check subscription",
    sub: "Resolve plan & entitlements",
  },
  {
    id: "get_contract",
    name: "Validate contract",
    sub: "Check status & eligibility",
  },
  {
    id: "retrieve_policies",
    name: "Find the right guidance",
    sub: "Retrieve tier-specific policies",
  },
  {
    id: "resolution",
    name: "Resolve or take action",
    sub: "Answer, act, or hand off",
  },
];

export function workflowFor(message?: Message) {
  return stages.map((stage) => {
    let status: Step["status"] | undefined;
    if (stage.id !== "resolution") {
      status = message?.steps?.find((step) => step.id === stage.id)?.status;
    } else if (message?.interrupted) {
      status = "error";
    } else if (
      message?.steps?.some(
        (step) =>
          step.status === "running" &&
          [
            "execute_action",
            "generate_answer",
            "create_handoff",
            "verify_grounding",
          ].includes(step.id),
      )
    ) {
      status = "running";
    } else if (message?.content) {
      status = message.escalated ? "error" : "done";
    }
    if (message?.interrupted && status === "running") status = "error";
    return { ...stage, status };
  });
}
