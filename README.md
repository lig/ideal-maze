# Ideal maze

This project demonstrates an algorithm for building a maze and states a conjecture about the mazes that algorithm produces.

## What an ideal maze is

An ideal maze is laid out on an integer grid. Two rules define it.

Any cell can be reached from any other cell. The open passages stay connected, so the maze never shuts a cell off from the rest.

The maze is also full of walls. It already holds so many that placing one more wall, anywhere a wall can still go, would break the first rule. Some pair of cells would no longer be able to reach each other.

Together, the two rules say the passages are exactly enough. There is a route between every pair of cells, and there is no spare opening left.

## How the algorithm builds one

The construction starts from a rectangle whose width and height are coprime whole numbers. A ray leaves the bottom-left corner at 45 degrees, splitting that corner's right angle in half, and travels inside the rectangle. When the ray meets a side it reflects, with the angle in matching the angle out, and it stops when it reaches another corner.

The ray crosses the grid one cell at a time. Whenever it arrives at a grid point that its earlier path has already crossed, it places two walls around the cell it is leaving. Those walls meet at that point and form a corner along the direction of the ray.

## The conjecture

The main conjecture is that this procedure always builds an ideal maze. For every coprime width and height, the walls it places satisfy both rules: every cell can still reach every other cell, and adding any further wall would break that.

## Serve the page

From the project directory, `just run` starts a local server and prints a URL to open. The default is http://127.0.0.1:8765/. Pass another port if that one is taken:

```
just run
just run 8080
```

The same server can be started with Python alone:

```
python -u -m http.server 8765 -d . -b 127.0.0.1
```

`-u` prints the URL immediately, `-d .` serves this directory, and `-b 127.0.0.1` keeps the server on localhost. Stop either one with Ctrl-C.
