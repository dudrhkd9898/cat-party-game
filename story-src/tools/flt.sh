grep -v "agent-proxy\|google\|allow\|README\|Allowed\|If a host\|WebSocket connection" | cut -c1-${1:-900}
