# Notion schema — v1

## Sessions
Required properties:
- Session ID (title)
- Game (text/select)
- Player (text)
- Opponent (text)
- Mode (text/select)
- Started At (date)
- Ended At (date)
- Duration Seconds (number)
- Result (select: win, loss, draw)
- Score (number)
- Difficulty (text/select)
- Move Count (number)
- Board State (text)
- Move Log (text)
- Sync Status (text/select)
- Analysis Status (text/select)

## Scores
Required properties:
- Player (title)
- Game (text/select)
- Wins (number)
- Losses (number)
- Draws (number)
- Total Sessions (formula or number)
- Current Streak (number)
- Last Played (date)
