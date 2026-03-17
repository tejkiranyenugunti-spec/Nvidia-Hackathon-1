from langgraph.graph import StateGraph, END
from typing import TypedDict, Optional, Any

from agent import nodes


class AgentState(TypedDict, total=False):
    user_input: str
    origin: Optional[dict]
    destination: Optional[dict]
    accessibility_profile: dict
    safety_result: Optional[dict]
    accessibility_features: list
    barriers: list
    raw_route: Optional[dict]
    accessible_route: Optional[dict]
    directions: Optional[str]
    voice_text: Optional[str]
    barrier_report: Optional[dict]
    error: Optional[str]


def _after_safety(state: AgentState) -> str:
    if not state.get("safety_result", {}).get("safe", True):
        return "unsafe"
    if state.get("barrier_report"):
        return "barrier_report"
    return "safe"


def _after_plan_route(state: AgentState) -> str:
    if state.get("error"):
        return "no_route"
    return "route_found"


def build_agent_graph():
    graph = StateGraph(AgentState)

    graph.add_node("parse_request", nodes.parse_request_node)
    graph.add_node("safety_check", nodes.safety_check_node)
    graph.add_node("fetch_accessibility_data", nodes.fetch_accessibility_node)
    graph.add_node("check_barriers", nodes.check_barriers_node)
    graph.add_node("plan_route", nodes.plan_route_node)
    graph.add_node("generate_guidance", nodes.generate_guidance_node)
    graph.add_node("voice_output", nodes.voice_output_node)
    graph.add_node("save_barrier", nodes.save_barrier_node)
    graph.add_node("suggest_alternatives", nodes.suggest_alternatives_node)
    graph.add_node("unsafe_response", nodes.unsafe_response_node)

    graph.set_entry_point("parse_request")
    graph.add_edge("parse_request", "safety_check")

    graph.add_conditional_edges(
        "safety_check",
        _after_safety,
        {
            "unsafe": "unsafe_response",
            "barrier_report": "save_barrier",
            "safe": "fetch_accessibility_data",
        },
    )

    graph.add_edge("unsafe_response", END)

    graph.add_edge("save_barrier", END)
    graph.add_edge("fetch_accessibility_data", "check_barriers")
    graph.add_edge("check_barriers", "plan_route")

    graph.add_conditional_edges(
        "plan_route",
        _after_plan_route,
        {
            "no_route": "suggest_alternatives",
            "route_found": "generate_guidance",
        },
    )

    graph.add_edge("suggest_alternatives", END)
    graph.add_edge("generate_guidance", "voice_output")
    graph.add_edge("voice_output", END)

    return graph.compile()
