# QM

*Juillet 2026*

We're open-sourcing an agent harness we call **QM**.

It allows startups (and YC) to work with a fleet of OpenClaw-like agents. Every employee and project gets one, as needed.

It's designed to be easy to administer and especially helpful for work-related tasks.

## Comment QM coordonne les agents

Chaque demande passe par QM, qui l’attribue à l’agent adapté. Les agents peuvent ensuite utiliser les outils et les données autorisés avant de renvoyer leur résultat.

```mermaid
flowchart TB
    U([Utilisateur]) --> QM[QM Orchestrateur]
    QM --> A1[Agent personnel]
    QM --> A2[Agent projet]
    QM --> A3[Agent spécialisé]
    A1 --> T[(Outils et données)]
    A2 --> T
    A3 --> T
    T --> R([Résultat])

    classDef primary fill:#5b3ea6,color:#ffffff,stroke:#4a3290,stroke-width:2px
    classDef agent fill:#f0ecfb,color:#37236f,stroke:#9b87d1,stroke-width:1.5px
    classDef endpoint fill:#ffffff,color:#374151,stroke:#c9c0e4,stroke-width:1.5px
    class QM primary
    class A1,A2,A3 agent
    class U,T,R endpoint
```

YC has experimented with several harnesses, and this is the result of those learnings.

The first was a basic agent loop in Ruby, with some tools that could access internal data. It was easy for people to get value from on day one, but it was limited in the scope of what it could do.

Next we provisioned over 50 Hermes agents for individual employees to work as personal assistants.

We also wanted something that we could own and host ourselves. The open source ecosystem is incredibly important, and we want to see it continue to develop.

The code is available on GitHub:

<https://github.com/yc-software/qm>

---

## Notes

[^1]: Short for *quartermaster*, the person on a ship who coordinates below decks to keep things in order.
