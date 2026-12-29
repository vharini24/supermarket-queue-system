import joblib
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

df = pd.read_csv("ml/data/clean.csv")
X = df[["ArtNum"]]      # input: number of items
y = df["TranTime"]      # answer: seconds

# keep 20% hidden from the model, to test it fairly
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = LinearRegression()
model.fit(X_train, y_train)   # this line is the training

print(f"Learned: seconds = {model.intercept_:.1f} + {model.coef_[0]:.2f} x items")

predictions = model.predict(X_test)
formula = 30 + 5 * X_test["ArtNum"]
print(f"My formula, average error: {mean_absolute_error(y_test, formula):.1f} s")
print(f"ML model, average error:   {mean_absolute_error(y_test, predictions):.1f} s")

joblib.dump(model, "ml/billing_model.joblib")
print("Model saved")