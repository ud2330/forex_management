import math
import random
from datetime import datetime, timedelta


PAIRS = [
    {"code": "USD/INR", "name": "US Dollar / Indian Rupee",         "base": 83.5,   "region": "South Asia",   "volatility": "Medium",    "hours": "9AM-5PM IST"},
    {"code": "AED/INR", "name": "UAE Dirham / Indian Rupee",        "base": 22.73,  "region": "South Asia",   "volatility": "Low",       "hours": "9AM-5PM IST"},
    {"code": "SAR/INR", "name": "Saudi Riyal / Indian Rupee",       "base": 22.24,  "region": "South Asia",   "volatility": "Low",       "hours": "9AM-5PM IST"},
    {"code": "EUR/USD", "name": "Euro / US Dollar",                 "base": 1.085,  "region": "Global",       "volatility": "Medium",    "hours": "24/5"},
    {"code": "GBP/USD", "name": "British Pound / US Dollar",        "base": 1.271,  "region": "Europe",       "volatility": "High",      "hours": "24/5"},
    {"code": "USD/JPY", "name": "US Dollar / Japanese Yen",         "base": 149.5,  "region": "Asia Pacific", "volatility": "Low",       "hours": "24/5"},
    {"code": "EUR/INR", "name": "Euro / Indian Rupee",              "base": 90.2,   "region": "Europe",       "volatility": "Medium",    "hours": "9AM-5PM IST"},
    {"code": "GBP/INR", "name": "British Pound / Indian Rupee",     "base": 105.8,  "region": "Europe",       "volatility": "High",      "hours": "9AM-5PM IST"},
    {"code": "AUD/USD", "name": "Australian Dollar / US Dollar",    "base": 0.655,  "region": "Pacific",      "volatility": "Medium",    "hours": "24/5"},
    {"code": "USD/SGD", "name": "US Dollar / Singapore Dollar",     "base": 1.342,  "region": "Asia Pacific", "volatility": "Low",       "hours": "24/5"},
    {"code": "USD/CAD", "name": "US Dollar / Canadian Dollar",      "base": 1.363,  "region": "Americas",     "volatility": "Low",       "hours": "24/5"},
    {"code": "NZD/USD", "name": "NZ Dollar / US Dollar",            "base": 0.612,  "region": "Pacific",      "volatility": "Medium",    "hours": "24/5"},
    {"code": "USD/CNY", "name": "US Dollar / Chinese Yuan",         "base": 7.24,   "region": "Asia Pacific", "volatility": "Low",       "hours": "9AM-5PM CST"},
    {"code": "USD/TRY", "name": "US Dollar / Turkish Lira",         "base": 32.1,   "region": "Europe",       "volatility": "High",      "hours": "24/5"},
    {"code": "BTC/USD", "name": "Bitcoin / US Dollar",              "base": 67400,  "region": "Global",       "volatility": "Very High", "hours": "24/7"},
]


def make_history(base: float, days: int = 30):
    v = base
    result = []
    for i in range(days):
        v += (math.sin(i * 2.3 + base) * 0.5 + (random.random() - 0.49)) * base * 0.006
        d = datetime.now() - timedelta(days=(days - 1 - i))
        result.append({
            "label": d.strftime("%-d %b"),
            "rate": round(v, 4),
            "sma7": round(v * (1 + (random.random() - 0.5) * 0.002), 4),
        })
    return result


def get_signal(history: list) -> dict:
    last = history[-1]["rate"]
    avg5 = sum(h["rate"] for h in history[-5:]) / 5
    pct = abs((last - avg5) / avg5 * 100)
    return {"up": last >= avg5, "pct": f"{pct:.2f}"}


def make_week(base: float):
    v = base
    result = []
    for day in ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]:
        v += (random.random() - 0.49) * base * 0.004
        result.append({"day": day, "rate": round(v, 4)})
    return result


def make_forecast(base: float):
    v = base
    result = []
    for i in range(24):
        v += (random.random() - 0.49) * base * 0.003
        result.append({"hour": f"{i}:00", "forecast": round(v, 4)})
    return result


def make_strength():
    currencies = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "INR"]
    data = [
        {
            "currency": c,
            "score": round(random.random() * 40 + 50, 1),
            "change": round((random.random() - 0.5) * 4, 2),
        }
        for c in currencies
    ]
    return sorted(data, key=lambda x: x["score"], reverse=True)


def make_news():
    return [
        {"title": "India GDP growth beats forecasts at 8.4 percent",                        "effect": "Strengthens the Rupee",               "impact": "High",   "direction": "up"},
        {"title": "US Federal Reserve holds interest rates steady for second quarter",       "effect": "Dollar remains firm globally",        "impact": "High",   "direction": "up"},
        {"title": "Global oil prices rise on supply disruption concerns",                    "effect": "Weakens oil-importing currencies",    "impact": "Medium", "direction": "down"},
        {"title": "RBI keeps benchmark rate unchanged at monetary policy meeting",           "effect": "Rupee stability expected short-term", "impact": "High",   "direction": "up"},
        {"title": "UK inflation data misses analyst expectations by 0.3 percent",            "effect": "Pound faces downward pressure",       "impact": "Medium", "direction": "down"},
        {"title": "Gulf remittances to India reach record high this quarter",                "effect": "Increased demand supports Rupee",     "impact": "Medium", "direction": "up"},
    ]


def make_events():
    return [
        {"when": "This week",  "event": "US Consumer Price Index (inflation report)",    "expected_impact": "Very High — moves the Dollar significantly"},
        {"when": "Next week",  "event": "RBI Monetary Policy Committee decision",        "expected_impact": "Very High — directly sets Rupee direction"},
        {"when": "Next week",  "event": "UK Quarterly GDP data release",                 "expected_impact": "Medium — affects the British Pound"},
        {"when": "This month", "event": "US Federal Reserve interest rate announcement", "expected_impact": "Very High — affects all currencies globally"},
        {"when": "This month", "event": "India trade balance figures",                   "expected_impact": "Medium — reflects Rupee demand vs supply"},
    ]
