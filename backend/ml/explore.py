import pandas as pd

df = pd.read_csv("ml/data/POS_transactions_20190328-20190410.csv", sep=None, engine="python")

print(df.head())
print(df.shape)
print(df.dtypes)
print(df.describe())