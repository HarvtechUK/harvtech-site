#!/usr/bin/env bash
# Checks each host in HOSTS and prints a Markdown report.
#
# Exit code: 0 = all healthy, 1 = at least one problem, 2 = bad usage.
#
#   HOSTS="harvtech.co.uk www.harvtech.co.uk" WARN_DAYS=30 ./site-watch.sh
set -uo pipefail

if [ -z "${HOSTS:-}" ]; then
  echo "Set HOSTS to a space-separated list of host names." >&2
  exit 2
fi
warn_days="${WARN_DAYS:-30}"
now=$(date +%s)
problems=0

# "Dec 11 23:59:59 2026 GMT" to seconds. GNU date (CI) and BSD date
# (macOS) take different flags, so try one and then the other.
to_epoch() {
  date -d "$1" +%s 2>/dev/null || date -j -u -f "%b %e %T %Y %Z" "$1" +%s 2>/dev/null
}

echo "| Host | Certificate | Home page | Result |"
echo "| --- | --- | --- | --- |"

for host in $HOSTS; do
  notes=()

  # Read the certificate without validating it, so an expired one can
  # still report its date. curl below does the validating.
  end=$(echo | openssl s_client -connect "$host:443" -servername "$host" 2>/dev/null \
    | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
  if [ -z "$end" ] || ! end_epoch=$(to_epoch "$end"); then
    certificate="could not be read"
    notes+=("no readable certificate")
  elif [ "$end_epoch" -le "$now" ]; then
    certificate="expired $end"
    notes+=("certificate has expired")
  else
    days=$(((end_epoch - now) / 86400))
    certificate="$days days left"
    if [ "$days" -lt "$warn_days" ]; then
      notes+=("certificate renewal looks stuck")
    fi
  fi

  # Follows redirects, so this is what a visitor ends up with. curl fails
  # if any step cannot connect or has a bad certificate, even when an
  # earlier redirect answered. Retries cover a one-off network blip.
  if code=$(curl -sSL -o /dev/null -w '%{http_code}' --max-time 20 \
    --retry 2 --retry-delay 3 --retry-connrefused "https://$host/" 2>/dev/null); then
    page="HTTP $code"
  elif [ "$code" = "000" ]; then
    page="no secure connection"
  else
    page="HTTP $code, then no secure connection"
  fi
  if [ "$page" != "HTTP 200" ]; then
    notes+=("home page does not load")
  fi

  if [ "${#notes[@]}" -eq 0 ]; then
    result="OK"
  else
    result=$(printf '%s; ' "${notes[@]}")
    result="**${result%; }**"
    problems=1
  fi
  echo "| $host | $certificate | $page | $result |"
done

if [ "$problems" -eq 1 ]; then
  cat <<'HELP'

**If the harvtech.co.uk certificate is the problem:** Front Door is waiting for proof of domain ownership.

1. Generate a new validation token for the `harvtech-co-uk` custom domain in Front Door (it lasts seven days).
2. Run the Infra workflow on `main`, which saves the new token to Terraform state.
3. Run the DNS workflow on `main`, which publishes it as the `_dnsauth` TXT record.

Front Door then approves the domain and issues a certificate, usually within a few hours.
HELP
fi
exit "$problems"
