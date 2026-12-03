Steg 28.8 – Worker Invitations
Just nu kan en OWNER tilldela en befintlig WORKER utan att personen godkänner det. Det bör vi åtgärda.

Jag föreslår följande flöde:
1. OWNER bjuder in en användare via e-post.
2. Systemet skapar en unik engångstoken.
3. Mottagaren accepterar inbjudan.
4. Ett WORKER-konto skapas om användaren saknar konto.
5. ProjectMembership skapas.
Inbjudan gäller i 48 timmar. Token lagras hashad i databasen. Befintliga OWNER-konton ska aldrig automatiskt ändra roll.

Vi börjar med att utforma Prisma-modellen ProjectInvitation.

Lärandemål: Token Security, Invitation Flows, Expiration och Transaction Management.