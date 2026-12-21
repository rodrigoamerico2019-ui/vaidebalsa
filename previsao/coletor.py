"""
Coletor da Previsão da Balsa. Rode a cada 20 minutos.

Fontes desta versão:
  1. Google Routes (trânsito chegando à balsa), se houver chave configurada
  2. Clima no canal de São Sebastião: vento, rajadas e chuva (Open-Meteo)
  3. Nível do mar / maré (Open-Meteo Marine), opcional

Cada fonte é independente: se uma falhar, as outras continuam gravando.
"""
import sys

import requests

import banco
import config

TIMEOUT = 20


def coletar_google(momento):
    if not config.GOOGLE_API_KEY:
        print("[google] sem GOOGLE_MAPS_API_KEY; pulando")
        return []
    hora = momento.hour
    if not (config.GOOGLE_HORA_INICIO <= hora < config.GOOGLE_HORA_FIM):
        print("[google] fora do horário configurado; pulando para economizar cota")
        return []

    linhas = []
    for rota in config.ROTAS:
        corpo = {
            "origin": {"location": {"latLng": {"latitude": rota["origem"][0], "longitude": rota["origem"][1]}}},
            "destination": {"location": {"latLng": {"latitude": rota["destino"][0], "longitude": rota["destino"][1]}}},
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
        }
        try:
            r = requests.post(
                "https://routes.googleapis.com/directions/v2:computeRoutes",
                json=corpo,
                headers={
                    "X-Goog-Api-Key": config.GOOGLE_API_KEY,
                    "X-Goog-FieldMask": "routes.duration,routes.staticDuration,routes.distanceMeters",
                },
                timeout=TIMEOUT,
            )
            r.raise_for_status()
            rotas = r.json().get("routes", [])
            if not rotas:
                print(f"[google] {rota['nome']}: sem rota retornada")
                continue
            dados = rotas[0]
            com_transito = int(dados["duration"].rstrip("s"))
            sem_transito = int(dados.get("staticDuration", dados["duration"]).rstrip("s"))
            indice = round(com_transito / sem_transito, 3) if sem_transito else None
            linhas.append({
                "momento": momento.isoformat(),
                "fonte": "google_routes",
                "chave": rota["nome"],
                "valor": indice,
                "extra": {
                    "segundos_com_transito": com_transito,
                    "segundos_sem_transito": sem_transito,
                    "metros": dados.get("distanceMeters"),
                },
            })
            print(f"[google] {rota['nome']}: índice {indice}")
        except Exception as e:  # uma rota com erro não derruba as outras
            print(f"[google] {rota['nome']}: ERRO {e}")
    return linhas


def coletar_clima(momento):
    lat, lon = config.TERMINAL_SAO_SEBASTIAO
    try:
        r = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation",
                "wind_speed_unit": "kn",
                "timezone": config.FUSO,
            },
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        atual = r.json().get("current", {})
    except Exception as e:
        print(f"[clima] ERRO {e}")
        return []

    linhas = []
    for chave, campo in [
        ("vento_nos", "wind_speed_10m"),
        ("rajada_nos", "wind_gusts_10m"),
        ("direcao_vento_graus", "wind_direction_10m"),
        ("chuva_mm", "precipitation"),
    ]:
        if campo in atual:
            linhas.append({
                "momento": momento.isoformat(),
                "fonte": "clima",
                "chave": chave,
                "valor": atual[campo],
            })
    print(f"[clima] {len(linhas)} variáveis gravadas")
    return linhas


def coletar_mare(momento):
    lat, lon = config.TERMINAL_SAO_SEBASTIAO
    try:
        r = requests.get(
            "https://marine-api.open-meteo.com/v1/marine",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "sea_level_height_msl",
                "timezone": config.FUSO,
            },
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        valor = r.json().get("current", {}).get("sea_level_height_msl")
    except Exception as e:
        print(f"[maré] indisponível ({e}); seguindo sem maré")
        return []
    if valor is None:
        print("[maré] sem valor para este ponto")
        return []
    print(f"[maré] nível {valor} m")
    return [{
        "momento": momento.isoformat(),
        "fonte": "mare",
        "chave": "nivel_mar_m",
        "valor": valor,
    }]


def main():
    momento = banco.agora_local().replace(second=0, microsecond=0)
    print(f"=== Coleta {momento.isoformat()} ===")
    linhas = []
    for coletar in (coletar_google, coletar_clima, coletar_mare):
        linhas.extend(coletar(momento))
    total = banco.gravar(linhas)
    print(f"=== {total} leituras gravadas ===")
    return 0 if total else 1


if __name__ == "__main__":
    sys.exit(main())
