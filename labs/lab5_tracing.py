"""Lab 5: one trace, many hops, with GenAI attributes on the model span.

Prints spans to the console so it runs offline. In Azure, replace the console
exporter with configure_azure_monitor() from azure-monitor-opentelemetry, and add
OpenAIInstrumentor from opentelemetry-instrumentation-genai-openai for automatic model spans.
Timings and token counts below are illustrative.
"""
import time

from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor, SpanExporter, SpanExportResult

rows = []


class TableExporter(SpanExporter):
    """Collects finished spans so we can print a compact waterfall."""
    def export(self, spans):
        rows.extend(spans)
        return SpanExportResult.SUCCESS


provider = TracerProvider()
provider.add_span_processor(SimpleSpanProcessor(TableExporter()))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("ai-native-cloud-lab")


def hop(name: str, seconds: float, **attrs) -> None:
    with tracer.start_as_current_span(name) as span:
        for k, v in attrs.items():
            span.set_attribute(k, v)
        time.sleep(seconds)


with tracer.start_as_current_span("POST /ask") as root:
    root.set_attribute("app.prompt_version", "support-v5")   # attributes only you know
    hop("gateway auth+quota", 0.02)
    hop("prompt shields", 0.03)
    hop("vector search", 0.05)
    hop("chat plan", 0.06, **{"gen_ai.request.model": "gpt-5.1", "gen_ai.usage.input_tokens": 812, "gen_ai.usage.output_tokens": 41})
    hop("tool order_status", 0.15)  # the slow hop is a downstream API, not the model
    hop("chat answer", 0.05, **{"gen_ai.request.model": "gpt-5.1", "gen_ai.usage.input_tokens": 905, "gen_ai.usage.output_tokens": 96})

trace_ids = {format(s.context.trace_id, "032x") for s in rows}
print(f"spans={len(rows)} trace_ids={len(trace_ids)}")
for s in sorted(rows, key=lambda s: s.start_time):
    ms = (s.end_time - s.start_time) / 1e6
    print(f"{s.name:<20} {ms:6.0f} ms  {dict(s.attributes) or ''}")
slowest = max((s for s in rows if s.name != "POST /ask"), key=lambda s: s.end_time - s.start_time)
print("slowest hop:", slowest.name)
