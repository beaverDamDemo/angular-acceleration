# AngularAcceleration

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.1.0.

## Prerequisites

Angular 22 requires Node.js ^22.22.3, ^24.15.0, or ^26.0.0. Run `npm ci` to install dependencies.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Simulation

Choose a single-gear rolling start, a six-gear rolling start, or a six-gear standing start. The simulation uses the selected ratios and final drive; six-gear runs shift automatically at the engine's configured shift RPM. Each run targets 1,609 m and stops after 180 seconds if it has not reached that distance. Changing a setting clears the previous result.

The engine curves and run results are estimates from a simplified, unvalidated model. The simulation uses the existing vehicle resistance and acceleration model, a fixed transmission constant, and a simple low-speed clutch-slip approximation; it does not model shift delays or establish real-world performance.

When recorded RPM samples are available, torque is interpolated at those RPMs; outside the recorded range, it is held at the nearest sample. Engines without RPM samples use evenly spaced torque data from zero to maximum RPM. Peak markers describe these estimated curves, and gear-shift markers show the first recorded sample in each new gear.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
