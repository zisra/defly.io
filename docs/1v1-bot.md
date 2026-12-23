# The 1v1 bot paper

[1v1-bot.pdf](1v1-bot.pdf) explains how the computer opponent of the 1v1 mode works and how it was trained from scratch, including the math and the results. The source is [1v1-bot.tex](1v1-bot.tex).

This page lists what to know before reading it. No machine learning course is needed.

## Courses that help

- **Calculus 1:** derivatives and the chain rule.
- **Linear algebra:** only vectors and multiplying a matrix by a vector.
- **Statistics:** only probability, averages and what a margin of error is.

If you have taken these, go straight to the videos on machine learning.

## Watch first

About an hour and a half in total, in this order:

| Video | Length | Helps with |
| --- | --- | --- |
| [But what is a neural network?](https://www.youtube.com/watch?v=aircAruvnKk) (3Blue1Brown) | 19 min | Section 2.4 |
| [Gradient descent, how neural networks learn](https://www.youtube.com/watch?v=IHZwWFHWa-w) (3Blue1Brown) | 21 min | Section 3.3 |
| [ArgMax and SoftMax](https://www.youtube.com/watch?v=KpKog-L9veg) (StatQuest) | 14 min | Section 2.4, the softmax formula |
| [Reinforcement Learning, by the Book](https://www.youtube.com/watch?v=NFo9v_yKQXA) (Mutual Information) | 18 min | Sections 3.1 and 3.2 |
| [An introduction to Policy Gradient methods](https://www.youtube.com/watch?v=5P7I-xPq8u8) (Arxiv Insights) | 20 min | Section 3.3, the hardest part of the paper |

Short on time? Watch the first and the last one.

## If the math is rusty

| Video | Length | Helps with |
| --- | --- | --- |
| [Linear transformations and matrices](https://www.youtube.com/watch?v=kYB8IZa5AuE) (3Blue1Brown) | 11 min | The network's formulas in Section 2.4 |
| [Visualizing the chain rule and product rule](https://www.youtube.com/watch?v=YG15m2VwSjA) (3Blue1Brown) | 16 min | Backpropagation in Section 3.3 |
| [Confidence Intervals, Clearly Explained](https://www.youtube.com/watch?v=TqOeMYtOc1w) (StatQuest) | 7 min | The margins of error in Section 6 |

## Optional articles

- [Key Concepts in RL](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html) (OpenAI Spinning Up): defines policy, return, value and advantage, the main terms of Section 3. Useful to look things up while reading.
- [Pong from Pixels](http://karpathy.github.io/2016/05/31/rl/) (Andrej Karpathy): trains a small network to play Pong with a simpler version of the same idea.
- [Proximal Policy Optimization](https://spinningup.openai.com/en/latest/algorithms/ppo.html) (OpenAI Spinning Up): more detail on the training method.

## Words the paper uses

| Word | Meaning |
| --- | --- |
| Agent | The bot |
| Policy | The rule that turns what the bot sees into probabilities for each action |
| Reward | Points for good or bad events, such as +1 for a win |
| Return | All later rewards added up, with distant ones counting less |
| Critic | A second network that predicts the return |
| Advantage | How much better an action turned out than the critic expected |
| Self-play | Training against copies of itself |
| Exploiter | A copy trained only to beat the bot, to reveal its weaknesses |
