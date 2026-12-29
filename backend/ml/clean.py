import pandas as pd

df = pd.read_csv("ml/data/POS_transactions_20190328-20190410.csv", sep=None, engine="python")
print("Before:", len(df))

df = df[df["WorkstationGroupID"] == 1]   # staffed counters only
df = df[df["TranTime"] >= 5]             # remove near-zero times
df = df[df["TranTime"] <= 600]           # remove over 10 minutes
df = df[df["ArtNum"] <= 100]             # remove huge baskets
df = df[df["Amount"] > 0]                # remove refunds

print("After:", len(df))
print(df[["ArtNum", "TranTime"]].describe())

df[["ArtNum", "TranTime"]].to_csv("ml/data/clean.csv", index=False)