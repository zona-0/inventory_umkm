#!/bin/bash
# monitor.sh - Script monitoring sederhana untuk server Linux (EC2) stokUMKM.
# Menampilkan & mencatat: waktu, load, CPU, RAM, disk, serta status dan latency (ms) endpoint aplikasi.
# Pemakaian : ./monitor.sh [URL] [INTERVAL_DETIK] [JUMLAH_PENGAMBILAN]
# Contoh    : ./monitor.sh http://localhost:4000/api/health 5 12

URL="${1:-http://localhost:4000/api/health}"
INTERVAL="${2:-5}"
COUNT="${3:-6}"
LOG="$HOME/monitor.log"

echo "=== Info Server ==="
echo "Hostname : $(hostname)"
echo "OS       : $(. /etc/os-release && echo "$PRETTY_NAME")"
echo "vCPU     : $(nproc)"
echo "RAM      : $(free -m | awk '/Mem:/ {print $2}') MB"
echo "Disk     : $(df -h / | awk 'NR==2 {print $2}') (terpakai $(df -h / | awk 'NR==2 {print $5}'))"
echo "Log file : $LOG"
echo
printf "%-20s %-6s %-6s %-6s %-6s %-8s %-10s\n" "WAKTU" "LOAD1" "CPU%" "RAM%" "DISK%" "HTTP" "LATENCY_MS"
printf "%-20s %-6s %-6s %-6s %-6s %-8s %-10s\n" "WAKTU" "LOAD1" "CPU%" "RAM%" "DISK%" "HTTP" "LATENCY_MS" > "$LOG"

cpu_usage() {   # hitung pemakaian CPU dari selisih /proc/stat selama 1 detik
  read -r _ u1 n1 s1 i1 w1 q1 sq1 _ < /proc/stat; sleep 1
  read -r _ u2 n2 s2 i2 w2 q2 sq2 _ < /proc/stat
  local t1=$((u1+n1+s1+i1+w1+q1+sq1)) t2=$((u2+n2+s2+i2+w2+q2+sq2))
  local dt=$((t2-t1)) di=$((i2-i1))
  [ "$dt" -eq 0 ] && echo 0 || echo $(( (100*(dt-di))/dt ))
}

for ((n=1; n<=COUNT; n++)); do
  TS=$(date '+%Y-%m-%d %H:%M:%S')
  LOAD=$(awk '{print $1}' /proc/loadavg)
  CPU=$(cpu_usage)
  RAM=$(free | awk '/Mem:/ {printf "%d", $3*100/$2}')
  DISK=$(df / | awk 'NR==2 {gsub("%","",$5); print $5}')
  # health check aplikasi + ukur latency (detik -> ms)
  RESULT=$(curl -s -o /dev/null -m 3 -w "%{http_code} %{time_total}" "$URL" 2>/dev/null)
  CODE=$(echo "$RESULT" | awk '{print $1}'); SEC=$(echo "$RESULT" | awk '{print $2}')
  [ -z "$CODE" ] && CODE="000"; [ "$CODE" = "000" ] && MS="gagal" || MS=$(awk -v s="$SEC" 'BEGIN {printf "%.0f", s*1000}')
  LINE=$(printf "%-20s %-6s %-6s %-6s %-6s %-8s %-10s" "$TS" "$LOAD" "$CPU" "$RAM" "$DISK" "$CODE" "$MS")
  echo "$LINE" | tee -a "$LOG"
  [ "$CODE" != "200" ] && echo "  PERINGATAN: aplikasi tidak merespons dengan baik (HTTP $CODE)"
  [ "$n" -lt "$COUNT" ] && sleep "$INTERVAL"
done
echo; echo "Selesai. Hasil tersimpan di $LOG"
