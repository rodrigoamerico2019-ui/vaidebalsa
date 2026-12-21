"""
Registra a FILA REAL observada (o dado que o modelo vai aprender a prever).

Enquanto não houver parceria com a Semil, anote à mão o tempo que aparece
no site oficial ou o que você viu na fila. Exemplos:

    python registrar_fila.py 90 sao_sebastiao
    python registrar_fila.py 30 ilhabela "vento forte, 4 balsas operando"
"""
import sys

import banco

TERMINAIS = {"sao_sebastiao", "ilhabela"}


def main():
    if len(sys.argv) < 3 or sys.argv[2] not in TERMINAIS:
        print(__doc__)
        return 1
    minutos = float(sys.argv[1])
    terminal = sys.argv[2]
    observacao = " ".join(sys.argv[3:])
    momento = banco.agora_local().replace(second=0, microsecond=0)
    banco.gravar([{
        "momento": momento.isoformat(),
        "fonte": "fila_manual",
        "chave": terminal,
        "valor": minutos,
        "extra": {"observacao": observacao} if observacao else {},
    }])
    print(f"Fila registrada: {terminal} = {minutos:.0f} min ({momento:%d/%m %H:%M})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
