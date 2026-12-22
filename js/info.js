/* Info mode: explains every control in two voices.
   "What it does" is the engineering answer. "Explain like I'm 15" is the plain one.
   With a mouse, rest on any button to see it. On touch screens, switch on Info and tap.
   The (i) marks beside headings work any time. */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const D = window.DATA || {}, A = window.AP || {}, EQ = D.EQ || {}, PF = A.PF || {}, FAULTS = A.FAULTS || {}, HAZ = A.HAZ || {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* key: [title, what it does, explain like I'm 15] */
const I = {
  /* top bar and menu */
  '#bInfo': ['Info mode', 'Turns info mode on and off. While it is on, tapping a button, slider or menu explains it and does not press it. Buttons that only open a page, menu or panel still open, so you can explore. On a computer you can also just rest the mouse on a button. The small i marks beside headings explain a whole panel at any time.', 'It is a "what does this do?" switch. Turn it on, poke anything, and nothing in the plant changes. Turn it off to drive the plant again.'],
  '#clock': ['Plant clock', 'Simulated time since the last reset, in hours, minutes and seconds. It runs faster when you raise the clock speed.', 'The stopwatch of the game. It counts plant time, not real time, so at ×10 it runs ten times faster than your phone clock.'],
  '#bRun': ['Pause and run', 'Freezes or resumes the plant model. While paused, nothing changes: no heat, no flow, no alarms.', 'Like pausing a video game. The reactor waits for you while you think or read.'],
  '#bAl': ['Alarms', 'Shows how many alarms are active and opens the Alarms page, where you can read and acknowledge them.', 'The number of warning lights blinking right now. Tap it to see what is wrong.'],
  '#bGame': ['Play shift', 'Starts a game shift: tasks pop up, you earn points and the crew earns salary and overtime. The plant still follows the same physics.', 'Story mode. You are the boss on shift, things go wrong, and you decide what to do. Good calls earn points and pay.'],
  '#bMore': ['Menu', 'Opens the extra controls: visual rpm, clock speed, Reset, Plant beside, DCS and Present.', 'The drawer where the less common buttons live, to keep the top bar tidy on a phone.'],
  '#vrpm': ['Visual rpm', 'Sets how fast the turbine and generator appear to spin in the 3D view. It is only for show and does not change the plant. The real shaft turns at 1800 rpm, too fast to see.', 'A slow-motion slider for the spinning parts. The real turbine spins 30 times a second, which would just look like a blur.'],
  '#speed': ['Clock speed', 'Runs the plant model 1 to 60 times faster than real time. Use ×10 or more for slow processes such as xenon, start-up or the condenser settling.', 'Fast forward. Some things in a power plant take an hour. ×60 lets you watch an hour in one minute.'],
  '#bIC': ['Reset', 'Loads a starting condition: full power, part load, ready to roll, or hot standby, at the start, middle or end of the fuel cycle. You can also save a snapshot of this run and come back to it.', 'Restart the level from a checkpoint. You choose how the plant starts, like starting a car that is already on the highway or still parked.'],
  '#bPlant': ['Plant beside', 'Keeps the 3D plant on screen next to the other pages, so you can see the equipment react while you use the controls.', 'Split screen. The buttons on one side, the real-looking plant on the other, so you see what your button did.'],
  '#bHmi': ['DCS', 'Opens the distributed control system screen: a live plant mimic with trend tiles and faceplates, laid out like a real operator display.', 'The screen real control room operators stare at all day. One big picture of the plant with live numbers on it.'],
  '#bPre': ['Present', 'Hides the controls and lets the auto camera tour the plant, for showing the simulator on a projector.', 'Movie mode. The camera flies around the plant on its own, good for showing friends or a class.'],
  '#exitP': ['Exit presentation', 'Leaves presentation mode and brings the controls back.', 'Stops the movie and gives you the buttons back.'],

  /* 3D view */
  '#cam': ['Camera', 'Jumps the 3D camera to a preset spot: inside the turbine hall, the overview, containment, the reactor, the turbine hall, the 500 kV substation or the control room.', 'Teleport for your eyes. Pick a place and the camera flies there.'],
  '#oNar': ['Auto camera', 'When on, the camera moves by itself to whatever matters right now, such as a pump that tripped or the flood in a drill. Drag the view to take over.', 'A camera operator who follows the action for you, like the replay camera in a basketball game.'],
  '#oFs': ['Full screen', 'Fills the screen with the 3D view. Press Esc or the button again to go back.', 'Makes the 3D plant as big as your screen.'],
  'foc:all': ['Full unit', 'Shows the whole unit: containment, turbine hall and substation.', 'Zoom out to see the whole power plant at once.'],
  'foc:nuc': ['Reactor focus', 'Moves the camera to the containment building and the nuclear side: reactor, steam generators, pumps and passive safety tanks.', 'Takes you to the part that makes the heat.'],
  'foc:tur': ['Turbine focus', 'Moves the camera to the turbine hall: turbines, generator, condenser and the engineers on rounds.', 'Takes you to the part that turns the heat into spinning, and the spinning into electricity.'],
  'foc:mcr': ['Control room', 'Moves inside the main control room with its panels, screens, switches and the crew at the desks.', 'Takes you to the room where people drive the plant.'],
  'cut:1': ['Cutaway', 'Cuts the buildings open so you can see the equipment inside.', 'Like a dollhouse with the wall removed, so you can look in.'],
  'cut:0': ['Exterior', 'Shows the buildings closed, as they look from outside.', 'What you would see standing outside the fence.'],
  'o:labels': ['Equipment labels', 'Shows or hides the name tags on the equipment.', 'Turns the name stickers on or off.'],
  'o:values': ['Values on labels', 'Adds live readings such as temperature, pressure and MW to the name tags.', 'Shows the live numbers next to each name, like a health bar.'],
  'o:flow': ['Flow markers', 'Shows moving dots along the pipes in the direction of flow.', 'Little dots that show which way the water and steam are moving.'],
  'o:ops': ['Engineers', 'Shows or hides the engineers walking around the plant.', 'Hides the people if you want a clean picture of the machines.'],
  'o:shell': ['Containment shell', 'Shows or hides the steel containment around the reactor.', 'The giant steel dome around the reactor. Hide it to look inside.'],
  'o:hall': ['Turbine building', 'Shows or hides the turbine hall walls and roof.', 'Takes the roof and walls off the turbine building.'],
  'o:rot': ['Slow rotation', 'Turns the camera slowly around the plant.', 'Makes the view spin slowly, like a display on a turntable.'],
  'canvas': ['3D plant', 'A live 3D model of the unit. Drag to turn, pinch or scroll to zoom, and tap equipment or a person to select them. The lights, steam, water and people follow the plant model.', 'It is not a movie. Everything you see is driven by the simulation, so if you trip the reactor, you will see it here.'],

  /* side panel */
  '#mTrip': ['Reactor trip', 'Opens the reactor trip breakers. All control rods drop into the core in about 2 seconds and fission stops. The turbine trips with it. Decay heat remains and must still be removed.', 'The big red emergency stop. Rods fall into the reactor like brakes and the chain reaction stops. The fuel stays hot for a while, like a stove burner after you switch it off.'],
  '#mTt': ['Turbine trip', 'Closes the turbine stop valves. Steam goes to the condenser through the bypass valves and the reactor runs back or trips.', 'Stops the spinning machine by cutting off its steam. The steam takes a shortcut to the cooler instead.'],
  '#mRst': ['Reset', 'Resets the reactor trip once the trip signals have cleared, so the rods can be withdrawn again.', 'You have to tell the safety system "OK, I understand" before it lets you start again.'],
  '#l3L': ['Load target', 'The electrical output you want, in MW. The turbine moves towards it at the ramp rate and the rods follow to keep temperature on program. 1200 MW means full load, so the output then follows the sea temperature.', 'How much electricity you want to make. At full load this one plant could supply a few million homes.'],
  '#l3LR': ['Load target slider', 'Same as the load target box: drag to set the MW you want.', 'Drag to choose how much power to make.'],
  '#l3R': ['Ramp rate', 'How fast the load may change, in percent of full power per minute. Faster ramps stress the fuel and the turbine more.', 'The speed limit for changing power. Slow is gentle on the machines.'],
  'go:reactor': ['Reactor page', 'Opens the Reactor page with rod control, boron and the core map.', 'Goes to the reactor controls.'],
  'go:turbine': ['Turbine page', 'Opens the Turbine page with the turbine, steam bypass, feedwater and sea water controls.', 'Goes to the turbine controls.'],
  'go:grid': ['Grid and sync', 'Opens the Grid page with the breakers, synchroscope and excitation.', 'Goes to the controls that connect the generator to the power lines.'],
  'go:training': ['Training', 'Opens the scored exercises.', 'Goes to the practice missions with scores.'],
  'go:trends': ['Trends', 'Opens the trend charts of the last hours.', 'Goes to the graphs of how things changed over time.'],
  'go:capability': ['Capability page', 'Opens the generator capability curve, which shows how much MW and Mvar the generator can give.', 'Goes to the shape that shows the generator limits.'],
  'go:passive': ['Passive safety page', 'Opens the passive safety systems: PRHR, makeup tanks, accumulators, IRWST, ADS and containment cooling.', 'Goes to the safety systems that work with gravity.'],
  'go:guide': ['Guide', 'Opens the glossary of terms.', 'Goes to the dictionary of plant words.'],
  '#opD': ['Take control', 'Lets you steer the selected person: tap the floor to walk there, or use the arrow keys or the on-screen pad.', 'You become that person in the 3D world and can walk them around.'],
  '#opR': ['Rounds', 'Sends the selected engineer on a patrol of the turbine floor stations, reading gauges as they go.', 'Like a security guard checking every door, the engineer checks every machine.'],
  '#opF': ['Follow', 'Locks the camera behind the selected person.', 'The camera follows them around, like a third-person game.'],
  '#rdR': ['Replay the raid', 'Plays the action scene again: two red pickups and a helicopter bring 26 armed intruders, and the six guards stop them in a ten-second shootout with machine guns and rockets. It is only for show and does not change the plant.', 'Watch the action movie part again. The good guys win.'],
  '#bSnd': ['Sound', 'Turns all sound on or off. You hear the turbine, steam, transformers, pumps, sea and alarms, and they follow the real plant values: trip the turbine and the hum winds down. Move closer to a machine to hear it better. Browsers keep a page silent until your first click or tap.', 'The volume switch. Fly close to the turbine and it gets louder, just like walking up to it.'],
  '#rdV': ['Sound on', 'Turns on the sound for the raid and the plant. The browser needs one tap from you before it allows any sound.', 'Tap this to hear the action.'],
  '#rdS': ['Skip', 'Ends the raid scene now. You can replay it from Security outside.', 'Skip the cutscene.'],
  '#clrF': ['Clear faults', 'Removes every fault you started. The plant then recovers through its own controls or your actions.', 'Undo all the problems you caused.'],
  '#shX': ['Close', 'Closes this panel.', 'Hides the panel so you can see the plant.'],
  'sh:0': ['Controls', 'Opens the protection, load and rod controls.', 'The main buttons for driving the plant.'],
  'sh:1': ['Load', 'Opens the load and ramp controls.', 'Choose how much electricity to make.'],
  'sh:2': ['People', 'Opens the people on shift. Pick someone to follow, drive or send to a job.', 'The team list. Pick a person.'],
  'sh:3': ['Tasks', 'Opens the field stations, jobs and fault scenarios.', 'Things you can send people to do, and problems you can cause.'],

  /* P&ID */
  '#pF': ['Find tag', 'Jumps to a piece of equipment on the drawing by its tag and opens its faceplate.', 'Search for a machine by name and the drawing scrolls to it.'],
  '#hF': ['Find tag', 'Jumps to a piece of equipment on the DCS screen by its tag and opens its faceplate.', 'Search for a machine by name.'],
  '#pP': ['Zoom in', 'Enlarges the drawing.', 'Makes it bigger.'],
  '#pM': ['Zoom out', 'Shrinks the drawing.', 'Makes it smaller.'],
  '#pR': ['Fit', 'Shows the whole drawing on screen.', 'Zooms out until everything fits.'],
  '#pW': ['Flow', 'Shows or hides the moving dashes that mark the direction of flow in the pipes.', 'Moving stripes show which way the water and steam are going.'],
  '#pV': ['Save SVG', 'Downloads the drawing as an SVG file with the current readings.', 'Saves the picture so you can print or share it.'],

  /* reactor */
  'rod:1': ['Withdraw M banks', 'Pulls the M (mechanical shim) control banks out of the core. Less absorber means more reactivity, so power and temperature rise. Works in manual rod control.', 'Pulls the "brakes" out a little, so the chain reaction speeds up.'],
  'rod:0': ['Hold rods', 'Stops rod motion.', 'Stop moving the rods.'],
  'rod:-1': ['Insert M banks', 'Drives the M banks into the core. More absorber means less reactivity, so power and temperature fall.', 'Pushes the brakes in a little, so the chain reaction slows down.'],
  '#rSp': ['Rod speed', 'How fast the banks move, in steps per minute. 264 steps is fully out.', 'How fast the brakes move in or out.'],
  '#rAO': ['AO bank target', 'Position of the AO (axial offset) bank. It shapes power between the top and bottom of the core and keeps the axial offset inside its band.', 'Keeps the fire even from top to bottom of the core, so one end does not get hotter than the other.'],
  '#sdO': ['Withdraw shutdown banks', 'Pulls the shutdown banks fully out, the first step of a start-up. They must be out before the M banks can make the reactor critical.', 'Takes off the safety lock before starting the reactor.'],
  '#sdI': ['Insert shutdown banks', 'Drives the shutdown banks fully in for extra shutdown margin.', 'Puts the safety lock back on.'],
  '#p10': ['Block 35% flux trip (P-10)', 'Above 10% power, blocks the low-setting flux trip so you can go past 35% without tripping. It re-arms by itself when power falls below about 8%.', 'While starting up there is an extra strict speed limit. Once you are safely past 10%, this switch lifts it so you can go faster.'],
  'bo:borate': ['Borate', 'Adds boric acid to the coolant. Boron absorbs neutrons, so reactivity falls. Slow but even across the whole core.', 'Adds "slow-down salt" to the water. The whole core calms down a little.'],
  'bo:off': ['Stop boron', 'Stops boration or dilution.', 'Stop adding or removing the slow-down salt.'],
  'bo:dilute': ['Dilute', 'Adds pure water, lowering the boron concentration. Reactivity rises. Used through the fuel cycle as the fuel burns.', 'Waters down the slow-down salt, so the reactor speeds up a little.'],
  '#rTrip': ['Reactor trip', 'Opens the trip breakers. All rods drop and fission stops within seconds.', 'Emergency stop for the reactor.'],
  '#rRst': ['Reset trip', 'Closes the trip breakers again once no trip signal is present.', 'Tells the safety system you are ready to start again.'],

  /* turbine */
  '#tL': ['Latch and roll', 'Latches the turbine trip mechanism and opens the valves to roll the shaft up to 1800 rpm on speed control, ready to synchronise.', 'Wakes the turbine up and spins it to the right speed before connecting it to the grid.'],
  '#tT': ['Turbine trip', 'Closes the stop valves and the turbine coasts down.', 'Stops the turbine.'],
  '#ltL': ['Load target', 'The MW you want from the generator. The turbine moves to it at the ramp rate.', 'How much electricity you want.'],
  '#ltLR': ['Load target slider', 'Drag to set the MW you want.', 'Drag to choose the power.'],
  '#ltR': ['Ramp rate', 'How fast load may change, in percent per minute.', 'The speed limit for changing power.'],
  '#lgL': ['Load target', 'The MW you want from the generator.', 'How much electricity you want.'],
  '#lgLR': ['Load target slider', 'Drag to set the MW you want.', 'Drag to choose the power.'],
  '#lgR': ['Ramp rate', 'How fast load may change, in percent per minute.', 'The speed limit for changing power.'],
  'v@gvM:auto': ['Governor auto', 'The governor valve is moved by the load and speed controller.', 'The computer opens and closes the steam tap for you.'],
  'v@gvM:manual': ['Governor manual', 'You set the governor valve position yourself with the slider.', 'You turn the steam tap by hand.'],
  '#gvS': ['Manual valve position', 'Governor valve opening in manual. More opening means more steam to the turbine and more MW, and the reactor has to keep up.', 'How far open the steam tap is. More open, more power.'],
  'v@dmM:tavg': ['Bypass in Tavg mode', 'The steam bypass opens when coolant temperature is above its program, for example after a load rejection. Normal at power.', 'If the turbine suddenly needs less steam, the extra steam is dumped to the cooler so the reactor does not overheat.'],
  'v@dmM:pressure': ['Bypass in pressure mode', 'The bypass holds steam header pressure at the setpoint. Used at hot standby and during start-up and cooldown.', 'Keeps the steam pressure steady, like a pressure cooker valve.'],
  '#dmS': ['Bypass pressure setpoint', 'The steam pressure the bypass holds in pressure mode, in MPa. Lowering it cools the plant down.', 'Lower it and the plant cools down slowly.'],
  'v@fwM:auto': ['Feedwater auto', 'Each steam generator level is held at 50% by the feedwater controller.', 'The computer keeps the water in the boilers at the right level.'],
  'v@fwM:manual': ['Feedwater manual', 'You set the feed flow to each steam generator with the sliders. Too little and the level falls to a trip; too much and it rises to a turbine trip.', 'You fill the boilers yourself. Careful: too empty or too full both cause a trip.'],
  '#fw1': ['SG 1 feed', 'Manual feedwater demand to steam generator 1, in percent of full flow.', 'How much water you pour into boiler 1.'],
  '#fw2': ['SG 2 feed', 'Manual feedwater demand to steam generator 2, in percent of full flow.', 'How much water you pour into boiler 2.'],
  'v@seP:18': ['Cool sea, 18 °C', 'Sets the sea water to 18 °C, as on a cool coast. The condenser runs at lower pressure and full load gives about 1233 MW.', 'Colder sea water cools the steam better, so the turbine squeezes out more power.'],
  'v@seP:30': ['Labrador, 30 °C', 'Sets the sea water to 30 °C, the assumed value for Labrador, Pangasinan. Full load is about 1200 MW.', 'Warm tropical sea, like the one off Pangasinan.'],
  'v@seP:32': ['Hot sea, 32 °C', 'Sets the sea water to 32 °C, as in a hot spell. Full load drops to about 1193 MW.', 'On a very hot month the sea is warm, so the plant makes a bit less power.'],
  '#seS': ['Sea water temperature', 'Sea water temperature entering the condenser, 15 to 35 °C. It sets condenser pressure, and so gross output and efficiency. Takes about 10 plant minutes to settle.', 'The colder the water that cools the used steam, the more work the turbine can get out of it. Same reason a cold drink cools you faster than a warm one.'],

  /* grid */
  '#uO': ['Open 52-U', 'Opens the 500 kV grid tie breaker. The unit leaves the Luzon grid; the generator then only feeds house load and the turbine must run back quickly.', 'Unplugs the whole plant from the power lines.'],
  '#uC': ['Close 52-U', 'Closes the grid tie breaker, connecting the switchyard to the Luzon grid.', 'Plugs the plant back into the power lines.'],
  '#gO': ['Open 52-G', 'Opens the generator breaker, separating the generator from the step-up transformers.', 'Disconnects the generator itself.'],
  '#gC': ['Close 52-G', 'Closes the generator breaker. Only safe when the synchroscope shows matched speed, voltage and phase, otherwise the shaft and windings take a heavy shock.', 'Connects the generator. Like jumping onto a moving merry-go-round: match its speed first or you get thrown.'],
  '#hs': ['House load', 'Power the plant uses itself, in MW: pumps, fans, lighting. Net to grid equals gross output minus house load.', 'The electricity the plant eats before selling the rest.'],
  '#auS': ['Auto sync', 'Lets the synchroniser match speed and voltage and close 52-G at the right moment.', 'The computer does the tricky timing of connecting to the grid for you.'],
  'tr:-3': ['Trim −3 rpm', 'Lowers turbine speed by 3 rpm while synchronising.', 'Slow the generator down a little to match the grid.'],
  'tr:-0.6': ['Trim −0.6 rpm', 'Lowers turbine speed by 0.6 rpm, a fine adjustment.', 'Slow it down a tiny bit.'],
  'tr:0': ['Zero trim', 'Removes the speed trim.', 'Back to normal speed.'],
  'tr:0.6': ['Trim +0.6 rpm', 'Raises turbine speed by 0.6 rpm, a fine adjustment.', 'Speed it up a tiny bit.'],
  'tr:3': ['Trim +3 rpm', 'Raises turbine speed by 3 rpm while synchronising.', 'Speed the generator up a little to match the grid.'],
  '#fld': ['Field on and off', 'Switches the generator field (excitation). No field means no voltage and no reactive power.', 'The generator needs a magnet inside to make electricity. This switches the magnet on or off.'],
  'v@exM:avr': ['AVR mode', 'The automatic voltage regulator holds terminal voltage at the reference.', 'The computer keeps the voltage steady.'],
  'v@exM:var': ['Mvar mode', 'Excitation holds a fixed reactive power output.', 'You choose how much "push" the generator gives to grid voltage.'],
  'v@exM:pf': ['Power factor mode', 'Excitation holds a fixed power factor, cos φ.', 'Keeps the ratio of useful power to total power fixed.'],
  '#vr': ['Voltage reference', 'Target generator voltage in AVR mode, per unit of rated. Raising it raises reactive power out to the grid.', 'Turn up the generator magnet a little and it helps hold up the grid voltage.'],
  '#qs': ['Reactive setpoint', 'Target reactive power in Mvar mode. Positive supplies vars (lagging, overexcited); negative absorbs them (leading, underexcited).', 'Reactive power does no work by itself but keeps voltage up on the lines, like air pressure in a hose.'],
  '#pf': ['cos φ setpoint', 'Target power factor in cos φ mode. Left of centre is leading, right is lagging.', 'How much of the generator output is useful power versus voltage support.'],

  /* start-up */
  '#suH': ['Load hot standby', 'Resets the plant to hot standby: rods in, coolant hot and at pressure, ready for a start-up.', 'Starts you with the engine warm but the car in park.'],
  '#suR': ['Load 20% power', 'Resets to 20% reactor power with the turbine ready to roll.', 'Skips the slow part of start-up and puts you at the starting line.'],

  /* trip logic */
  '#trM': ['Reactor trip', 'Manual reactor trip from the protection panel.', 'The emergency stop.'],
  '#trS': ['Safeguards actuation', 'Manually starts the safeguards: the reactor trips, main feedwater isolates, and the core makeup tanks and the PRHR heat exchanger start.', 'Turns on the main backup safety systems at once. The reactor stops and gravity-fed cooling takes over.'],
  '#trX': ['Reset', 'Resets a trip once its causes have cleared.', 'Tells the safety system you are ready again.'],

  /* passive */
  'face:PRHR': ['PRHR heat exchanger', 'Opens its faceplate. The passive residual heat removal exchanger sits in the IRWST and cools the core by natural circulation, with no pumps and no AC power.', 'A big radiator in a pool of water above the reactor. Hot water rises, cools, and sinks back by itself.'],
  'face:CMT': ['Core makeup tanks', 'Opens their faceplate. Two tanks of borated water at full coolant pressure that drain into the core by gravity when actuated.', 'Two water tanks above the reactor that pour in by gravity if coolant is lost.'],
  'face:PCS': ['Containment cooling water', 'Opens its faceplate. A tank on top of the shield building that runs water down the steel containment to cool it for 72 hours.', 'A huge water tank on the roof that pours water over the dome to cool it, like sweat on skin.'],
  '#psS': ['Safeguards actuation', 'Manually starts the safeguards: the reactor trips, main feedwater isolates, and the core makeup tanks and the PRHR heat exchanger start.', 'Turns on the main backup safety systems at once. The reactor stops and gravity-fed cooling takes over.'],
  '#psA': ['Open ADS stage 1', 'Opens the first stage of the automatic depressurization system, venting the reactor coolant system to the IRWST so low-pressure water can flow in later.', 'Opens a release valve to lower the pressure, so gravity-fed water can get in. Do this only when you mean it.'],

  /* alarms and trends */
  '#aA': ['Acknowledge all', 'Silences and acknowledges every alarm. An acknowledged alarm stays listed until its cause clears.', 'Tells the alarm "I saw you". It stops flashing, but the problem is still there until you fix it.'],
  '#aC': ['Copy log', 'Copies the event log to the clipboard with times, to paste into a report.', 'Copies the diary of what happened.'],
  '#trC': ['Save CSV', 'Downloads the recorded trend data as a CSV file for Excel or other tools.', 'Saves the graph numbers into a spreadsheet file.'],
  'v@trS:600': ['10 minutes', 'Shows the last 10 minutes of plant time.', 'Zoom the graphs to the last 10 minutes.'],
  'v@trS:1800': ['30 minutes', 'Shows the last 30 minutes.', 'The last half hour.'],
  'v@trS:3600': ['1 hour', 'Shows the last hour.', 'The last hour.'],
  'v@trS:10800': ['3 hours', 'Shows the last 3 hours. Useful for xenon, which takes hours to change.', 'The last 3 hours.'],

  /* capability */
  'q:150': ['150 Mvar', 'Sets the generator to supply 150 Mvar, a typical lagging operating point.', 'A normal amount of voltage support.'],
  'q:400': ['400 Mvar', 'Supplies 400 Mvar. At full MW the field heating limit is near 630 Mvar, so there is still room.', 'A lot of voltage support, but still inside the safe shape.'],
  'q:0': ['Unity', 'Zero reactive power: power factor 1.', 'All the output is useful power, none is voltage support.'],
  'q:-300': ['−300 Mvar', 'Absorbs 300 Mvar (underexcited). The limit on this side is near −400 Mvar at full MW, where the ends of the generator core overheat.', 'The generator soaks up voltage support instead of giving it. That is harder on the machine, so the safe area is smaller on this side.'],

  /* drills */
  'hz:eq': ['Start earthquake', 'Shakes the site at the chosen peak ground acceleration. Above 0.10 g the plant should shut down and be inspected; the design earthquake is 0.30 g.', 'Starts an earthquake. Small ones are fine, big ones make the plant shut down to be checked.'],
  'hz:ts': ['Start tsunami', 'The sea draws back, then the wave arrives about 30 seconds later. Above the 5 m site grade it floods the site, takes out offsite power and the passive systems take over.', 'Starts a tsunami. Watch the sea pull back, then rush in over the plant.'],
  'hz:ty': ['Start typhoon', 'Winds rise to the chosen speed. Above about 185 km/h the lines come down and a storm surge floods the site.', 'Starts a typhoon. Strong ones knock out the power lines and push sea water in.'],
  'hz:fl': ['Start lube oil fire', 'Lube oil burns at the turbine skid. The turbine trips and the fire team responds.', 'An oil fire next to the turbine. The crew puts it out.'],
  'hz:ft': ['Start transformer fire', 'A step-up transformer burns. The generator is cut off the grid.', 'The big transformer outside catches fire and the plant gets unplugged.'],
  'hz:bl': ['Start external blast drill', 'A fixed emergency response drill: AC power is lost and staff take cover.', 'A drill where the lights go out and everyone takes cover.'],
  'hl:eq': ['Earthquake size', 'Peak ground acceleration in g. 0.30 g is the design earthquake.', 'How hard the ground shakes. 1 g would be as strong as gravity.'],
  'hl:ts': ['Tsunami height', 'Wave height at the shore in metres. The site grade is 5 m in this training model.', 'How tall the wave is. Taller than 5 m and it floods the plant.'],
  'hl:ty': ['Typhoon wind', 'Sustained wind speed in km/h.', 'How fast the wind blows. Signal No. 5 is 185 km/h and up.'],
  'x:trip': ['Trip the reactor', 'Manual reactor trip during a drill. The right first move in most site emergencies.', 'Hit the brakes before the disaster hits.'],
  'x:end': ['Declare site clear', 'Ends the drill and lets the plant recover.', 'Says the danger is over.'],

  /* training */
  '#xN': ['Trainee name', 'Your name, saved with each score in the session record.', 'Type your name so your scores have your name on them.'],
  '#xC': ['Copy as table', 'Copies the session record as a table you can paste into Excel or a report.', 'Copies your scores.'],
  '#xD': ['Clear', 'Deletes the session record from this browser.', 'Erases your scores.'],
  'xa:hint': ['Hint', 'Shows a hint for the current step and costs 5 points.', 'A clue, but it costs you points.'],
  'xa:ctl': ['Go to controls', 'Opens the page with the controls you need for this step.', 'Takes you to the right buttons.'],
  'xa:min': ['All steps', 'Shows or hides the full list of steps.', 'Shows the whole checklist.'],
  'xa:list': ['Stop or results', 'Stops the exercise, or shows the results list.', 'Quit or see the scores.'],
  'xa:again': ['Run again', 'Restarts the same exercise from its starting condition.', 'Try again.'],
  'xa:close': ['Close', 'Closes the exercise panel.', 'Hide the mission box.'],

  /* guide */
  '#gQ': ['Search terms', 'Filters the glossary as you type.', 'Search the plant dictionary.'],
  'g:': ['All terms', 'Shows every term.', 'Show everything.'], 'g:pq': ['Power terms', 'Real power, reactive power, power factor and related terms.', 'Words about electricity.'], 'g:m': ['Machine terms', 'Turbine and generator terms.', 'Words about the spinning machines.'], 'g:s': ['Sync terms', 'Synchronising terms.', 'Words about connecting to the grid.'], 'g:p': ['Protection terms', 'Trip and protection terms.', 'Words about the safety systems.'],

  /* reset dialog */
  '#icL': ['Core life', 'Where the fuel is in its cycle. Beginning of cycle has high boron and a slower response; end of cycle has little boron and stronger temperature feedback.', 'New fuel versus old fuel. They behave a bit differently, like new and worn-out tyres.'],
  'ic:full': ['100% power', 'Starts at full power with xenon at equilibrium.', 'Start at full speed on the highway.'],
  'ic:p75': ['75% load', 'Starts at 75% load.', 'Start cruising a little slower.'],
  'ic:p50': ['50% load', 'Starts at 50% load.', 'Start at half speed.'],
  'ic:roll': ['20% power, ready to roll', 'Starts at 20% reactor power with the turbine ready to latch and roll.', 'Engine running, ready to connect to the grid.'],
  'ic:hzp': ['Hot standby', 'Starts hot and pressurised with rods in, ready for a start-up.', 'Engine warm, car in park.'],
  '#icS': ['Save snapshot', 'Saves this run in the browser so you can return to it later.', 'Save your game.'],
  '#icR': ['Restore snapshot', 'Goes back to the run you saved in this browser.', 'Load your saved game.'],
  'x0:': ['Cancel', 'Closes this box without changing anything.', 'Never mind.'],

  /* DCS and faceplates */
  'face2:RV': ['Reactor faceplate', 'Opens the reactor faceplate on the DCS.', 'Opens the reactor info card.'],
  'face2:HP': ['Turbine faceplate', 'Opens the turbine faceplate.', 'Opens the turbine info card.'],
  'face2:B52G': ['Breaker faceplate', 'Opens the generator breaker faceplate.', 'Opens the breaker info card.'],
  '#hT': ['Reactor trip', 'Manual reactor trip from the DCS.', 'The emergency stop.'],
  '#hX': ['Close DCS', 'Closes the DCS screen.', 'Back to the normal pages.'],
  '#hK': ['Acknowledge all', 'Acknowledges every alarm.', 'Tells every alarm "I saw you".'],
  '#fX': ['Close faceplate', 'Closes this faceplate.', 'Closes the info card.'],
  'pu': ['Pump switch', 'Starts or stops this pump. Green is running.', 'Turns this pump on or off.'],
  'cm': ['Faceplate command', 'Sends this command to the equipment, the same as the switch on a real control panel.', 'Pushes the button on this machine from the control room.'],

  /* people */
  'wa:talk': ['Talk', 'The person says one of their lines.', 'Chat with them.'],
  'wa:walk': ['Walk around', 'Starts or stops free walking with this person.', 'Let them wander, or make them stop.'],
  'wa:wc': ['Comfort room', 'Sends them to the CR. Their energy recovers.', 'Toilet break.'],
  'wa:badge': ['Check badge', 'Sends someone to check the visitor badge. Visitors need an escort.', 'Ask the visitor for her ID.'],
  'wa:x': ['Close', 'Closes the person card.', 'Hide the card.'],
  'k:f': ['Walk forward', 'Moves the person forward.', 'Go forward.'], 'k:b': ['Walk back', 'Moves the person back.', 'Go back.'], 'k:l': ['Turn left', 'Turns the person left.', 'Go left.'], 'k:r': ['Turn right', 'Turns the person right.', 'Go right.'],

  /* game */
  'g:start': ['Start shift', 'Begins a game shift with timed events, points, salaries and overtime.', 'Start the story mode.'],
  'g:help': ['Deal with it', 'Takes you to what this event needs: set the load target, or send or assign an engineer. The timer beside it shows the seconds left.', 'The "do something about it" button. Hurry, the clock is running.'],
  'g:end': ['End shift', 'Ends the shift and shows your score and the crew pay.', 'Clock out and see how you did.'],
  'g:snd': ['Sound', 'Turns game sounds on or off.', 'Mute or unmute.'],
  'g:ot': ['Stay for overtime', 'Extends the shift. Engineers earn 125% of their hourly rate, managers do not get overtime, and events come faster.', 'Work late for extra pay, but things get busier.'],
  'g:home': ['Go home', 'Ends the shift.', 'Clock out and go home.'],
  'g:again': ['Play again', 'Starts a new shift.', 'Another round.'],
  'g:c': ['Choice', 'Picks this answer to the event. Each choice changes points, crew mood, pay or the plant.', 'Your decision. Choose wisely, it has consequences.'],

  /* tabs */
  'tab:3d': ['3D plant', 'The live 3D plant with the main controls, people on shift and fault scenarios.', 'The whole plant you can walk around in.'],
  'tab:pid': ['P&ID', 'Piping and instrumentation diagram with live values. Tap equipment for its faceplate.', 'The plumbing map of the plant, with live numbers.'],
  'tab:reactor': ['Reactor', 'Rod control, boron, trip breakers, core map and reactivity.', 'The controls for the part that makes the heat.'],
  'tab:turbine': ['Turbine', 'Turbine control, governor, steam bypass, feedwater and sea water.', 'The controls for the spinning machine.'],
  'tab:grid': ['Grid', 'Single line, breakers, synchroscope and excitation.', 'Connecting the plant to the power lines.'],
  'tab:startup': ['Start-up', 'Step-by-step start-up from hot standby to full load.', 'The checklist for starting the plant.'],
  'tab:trip': ['Trip logic', 'The 16 protection functions, their setpoints and the four divisions.', 'The automatic safety referee and its rules.'],
  'tab:passive': ['Passive safety', 'PRHR, core makeup tanks, accumulators, IRWST, ADS and containment cooling.', 'The safety systems that work with gravity, no electricity needed.'],
  'tab:alarms': ['Alarms', 'Active alarms and the event log.', 'What is wrong right now, and the diary of what happened.'],
  'tab:trends': ['Trends', 'Charts of the main plant values over time.', 'Graphs.'],
  'tab:map': ['Operating map', 'Tavg program and axial offset band, with where the plant is now.', 'The "stay inside the lines" maps for the reactor.'],
  'tab:capability': ['Capability', 'The generator capability curve: how much MW and Mvar it can give.', 'The generator limits, drawn as a shape. Stay inside it.'],
  'tab:balance': ['Balances', 'Where the heat goes, energy and mass balance, and efficiency.', 'Follow the energy from fuel to electricity to the sea.'],
  'tab:hazard': ['Emergency drills', 'Earthquake, tsunami, typhoon, fires and a blast drill.', 'Disaster mode.'],
  'tab:training': ['Training', '22 scored exercises from normal operation to accidents and site hazards.', 'Practice missions with scores.'],
  'tab:guide': ['Guide', 'Glossary of plant and power terms.', 'The plant dictionary.'],
  'tab:basis': ['Basis', 'Where the numbers come from and what the model leaves out.', 'The sources and the honest limits of this simulator.'],

  /* panels (the i beside a heading) */
  'H:Equipment': ['Equipment', 'The main equipment of the unit. Tap one to fly to it and open its faceplate.', 'A list of the big machines. Tap one to visit it.'],
  'H:Live values': ['Live values', 'Key plant readings, updated every tick of the model.', 'The plant dashboard, like a car speedometer and fuel gauge.'],
  'H:Load and rods': ['Load and rods', 'Choose the MW you want and how fast to get there; choose automatic or manual rods.', 'The gas pedal of the plant.'],
  'H:People on shift': ['People on shift', 'The crew and visitors on site. Pick someone to follow, drive, send on rounds or give a job.', 'The team. Tap a name to play as them.'],
  'H:Reactor protection': ['Reactor protection', 'Status of the protection system and the manual trip and reset buttons.', 'The safety referee and the emergency stop.'],
  'H:Security outside': ['Security outside', 'Six guards patrol the ground outside the buildings. Tap a name to follow him, or replay the raid.', 'The guards who watch the fence, the roads and the sea wall.'],
  'H:Scenarios': ['Scenarios', 'Faults you can start on purpose to practise: electrical, turbine, heat sink, coolant, reactor and instrument failures.', 'Break something on purpose and see how the plant and you handle it.'],
  'H:Shift tasks': ['Shift tasks', 'Field stations and jobs for the selected engineer. They walk there and do the job in the 3D plant.', 'Send someone to fix or check a machine.'],
  'H:Live P&ID': ['Live P&ID', 'The plant drawn as pipes and symbols with live values. Red is hot leg, blue is cold leg, orange is steam, green is feedwater.', 'The plumbing map. Follow the water: reactor, boiler, turbine, cooler and back.'],
  'H:Rod control': ['Rod control', 'Control rods absorb neutrons. Withdrawing them raises reactivity and power; inserting lowers it. Auto rods follow the Tavg program.', 'Rods are the brakes of the reactor. Pull them out to speed up, push in to slow down.'],
  'H:Boron': ['Boron', 'Dissolved boric acid in the coolant, in ppm. A slow, even way to change reactivity over hours.', 'A salt in the water that slows the reaction. More salt, slower reaction.'],
  'H:Trip breakers': ['Trip breakers', 'The breakers that power the rod holding magnets. Opening them drops every rod.', 'Cut the power to the magnets and all the brakes drop at once.'],
  'H:Core map': ['Core map', 'Relative power of each of the 157 fuel assemblies. SD, M and AO mark the rod bank positions.', 'A heat map of the fuel, seen from above. Darker is hotter.'],
  'H:Bank position': ['Bank position', 'How far each rod bank is withdrawn, in steps. 264 is fully out.', 'How far each set of brakes is pulled out.'],
  'H:Reactivity balance': ['Reactivity balance', 'The parts that add and remove reactivity: rods, boron, xenon, temperature and power feedback. They sum to zero at steady power.', 'The tug of war that keeps the reactor steady. When everything adds to zero, power stays flat.'],
  'H:Power and temperature, last 20 minutes': ['Power and temperature', 'Reactor power and coolant temperatures over the last 20 minutes.', 'Graphs of the last 20 minutes.'],
  'H:Turbine control': ['Turbine control', 'Latch, roll, trip and load the turbine.', 'Start, stop and set the power of the turbine.'],
  'H:Governor valve': ['Governor valve', 'The valve that controls steam flow into the HP turbine.', 'The steam tap for the turbine.'],
  'H:Steam bypass': ['Steam bypass', 'Valves that send steam straight to the condenser when the turbine cannot take it.', 'An escape route for steam the turbine does not need.'],
  'H:Feedwater': ['Feedwater', 'Pumps that refill the steam generators with water from the condenser.', 'Refilling the boilers.'],
  'H:Shaft': ['Shaft', 'Speed, vibration and bearing readings of the turbine-generator shaft.', 'Health check of the spinning shaft.'],
  'H:Start sequence': ['Start sequence', 'The order to bring the turbine from stopped to on line.', 'The steps to start the turbine.'],
  'H:Sea water and efficiency': ['Sea water and efficiency', 'Sea water cools the condenser. Warmer sea, higher condenser pressure, less MW for the same reactor heat. The curve shows full-load output against sea temperature.', 'A power plant is a giant heat engine. The colder the "cold side", the more work you get, so cool sea water means more electricity.'],
  'H:Speed and load, last 20 minutes': ['Speed and load', 'Turbine speed and generator MW over the last 20 minutes.', 'Graphs of the turbine.'],
  'H:Single line': ['Single line', 'The electrical path from generator to the 500 kV grid, drawn as one line per circuit.', 'The wiring diagram from the generator to the power lines.'],
  'H:Synchroscope': ['Synchroscope', 'Shows the phase difference between generator and grid. Close 52-G when the pointer is slow and near 12 o\'clock.', 'A clock that tells you when the generator and grid are in step. Connect when the needle is almost still at the top.'],
  'H:Generator control': ['Generator control', 'Load, ramp and excitation of the main generator.', 'How much power and voltage the generator gives.'],
  'H:Excitation': ['Excitation', 'The DC field in the rotor. It sets the generator voltage and reactive power.', 'The strength of the generator magnet.'],
  'H:52-G generator': ['52-G generator breaker', 'Connects the generator to the step-up transformers.', 'The switch right next to the generator.'],
  'H:52-U grid tie': ['52-U grid tie', 'Connects the switchyard to the 500 kV Luzon grid.', 'The switch to the national power lines.'],
  'H:Start-up, hot standby to full load': ['Start-up', 'The full sequence: shutdown banks out, reactor critical, heat up, roll the turbine, synchronise, raise load.', 'The whole recipe for starting a nuclear plant, step by step.'],
  'H:Right now': ['Right now', 'The next step to do and the controls for it.', 'What to do next.'],
  'H:Protection functions, two-of-four': ['Protection functions', 'Each function trips when 2 of its 4 divisions see the value past the setpoint. One failed or bypassed division cannot trip the plant or stop a real trip.', 'Four judges watch each reading. If at least two say "danger", the plant trips. One broken judge cannot cause a false alarm or block a real one.'],
  'H:Trip status': ['Trip status', 'Whether the reactor and turbine are tripped, and the first signal that tripped them.', 'Who blew the whistle and why.'],
  'H:Event sequence': ['Event sequence', 'The order in which protection signals happened.', 'The replay of the trip, in order.'],
  'H:Manual actuation': ['Manual actuation', 'Buttons that start the passive systems by hand, before the automatic signals do.', 'Start the backup safety systems yourself.'],
  'H:Core cooling': ['Core cooling', 'How heat leaves the core now: forced flow, natural circulation, PRHR or boiling to the IRWST.', 'How the fuel is being kept cool right now.'],
  'H:Water and heat sinks': ['Water and heat sinks', 'Inventory left in the tanks that feed and cool the core: CMTs, accumulators, IRWST and the PCS tank.', 'How much backup water is left.'],
  'H:Automatic sequence': ['Automatic sequence', 'The order the passive systems start by themselves after an accident.', 'The safety systems start one after another on their own.'],
  'H:Alarms': ['Alarms', 'Active alarms, newest first. Unacknowledged ones flash.', 'Warning lights.'],
  'H:Event log': ['Event log', 'Every action and plant event with its plant time.', 'The diary of the plant.'],
  'H:Trends': ['Trends', 'Plant values over time. Pick a time window above.', 'Graphs.'],
  'H:Tavg program': ['Tavg program', 'Average coolant temperature rises from 291.7 °C at no load to 300.9 °C at full load. Automatic rods keep Tavg within 0.8 °C of this line.', 'The reactor should run a bit hotter when making more power. The dot must stay near the line.'],
  'H:Axial offset band': ['Axial offset band', 'The difference between power in the top and bottom halves of the core. Keep the dot inside the green band above 50% power.', 'Is the top or the bottom of the core hotter? Keep it balanced.'],
  'H:Operating point': ['Operating point', 'Where the generator is now: MW, Mvar, current, field and load angle.', 'The generator numbers right now.'],
  'H:Try it': ['Try it', 'Buttons that set reactive power so you can watch the dot move on the curve.', 'Push the generator around and watch the dot move.'],
  'H:Where the heat goes': ['Where the heat goes', 'About a third of the reactor heat becomes electricity. The rest goes into the sea through the condenser.', 'Only about a third of the heat becomes electricity. The rest warms the sea. Every steam power plant works like that.'],
  'H:Heat and mass balance': ['Heat and mass balance', 'Energy and water in versus out. Close to zero at steady state; the difference is energy or water being stored during transients.', 'What goes in must come out. If not, something is filling up or emptying.'],
  'H:Start a drill': ['Start a drill', 'Choose a natural or man-made emergency and its size, then press Start.', 'Pick a disaster.'],
  'H:What is happening': ['What is happening', 'Live status of the drill and what to do.', 'The news report during the disaster.'],
  'H:Design limits to compare with': ['Design limits', 'What the AP1000 is designed to withstand, for comparison with the drill size.', 'How much the real plant is built to survive.'],
  'H:Exercises': ['Exercises', 'Scored practice tasks. Each has steps, a time limit and a starting condition.', 'Missions.'],
  'H:Session record': ['Session record', 'Your exercise results in this browser.', 'Your scoreboard.'],
  'H:Pick an exercise': ['Pick an exercise', 'Choose a mission to start.', 'Pick a mission.'],
  'H:Terms': ['Terms', 'Glossary of plant and power words.', 'The dictionary.'],
  'H:Design values and sources': ['Design values and sources', 'The main numbers in the model and where they come from.', 'Where the numbers come from.'],
  'H:What the model leaves out': ['What the model leaves out', 'Simplifications and things not modelled. Read before using any number for real work.', 'The honest list of what this simulator does not do.']
};

/* families, written once */
const EQ15 = {
  RV: 'The pot where the fuel sits and the chain reaction makes heat. Water flows through it and comes out hot.',
  PZR: 'A tall tank that keeps the pressure right, so the water stays liquid at over 300 °C. It is part steam bubble, part water, like a shaken soda bottle.',
  SG1: 'A giant kettle. Hot reactor water runs through thousands of tubes and boils separate clean water into steam for the turbine.', SG2: 'The second giant kettle, same job as steam generator 1.',
  RCP: 'Big pumps that push the reactor water around the loop, like a heart pumping blood.',
  CVS: 'Cleans the reactor water and adjusts the salt (boron) in it.',
  CMT: 'Two backup water tanks above the reactor. If water is lost, they drain in by gravity.',
  ACC: 'Tanks of water pushed by compressed nitrogen, like a spray can. They squirt water in fast when pressure drops.',
  IRWST: 'A swimming pool of water inside the containment. It cools the PRHR radiator and can flood the reactor area if needed.',
  PRHR: 'A radiator in the pool. Hot water from the reactor rises into it, cools, and sinks back without any pump.',
  ADS: 'Release valves that lower reactor pressure in steps so the gravity tanks can pour water in.',
  PCS: 'A water tank on the roof that pours water over the steel dome to cool it, plus air flowing up the sides.',
  MSS: 'The big steam pipes from the kettles to the turbine, and the bypass that dumps extra steam.',
  HP: 'The first and smallest turbine. High pressure steam pushes its blades.', LP: 'Three big turbines that take the leftover steam. Most of the power comes from here.',
  MSR: 'Dries and reheats the steam between turbines, because wet steam erodes the blades.',
  COND: 'Cools the used steam back into water with sea water. It makes a vacuum that sucks the steam through the turbines.',
  FWP: 'Pumps that push the water back into the kettles.',
  GEN: 'Turns spinning into electricity with a magnet and copper coils. 1800 turns a minute.',
  B52G: 'The switch right next to the generator.', B52U: 'The switch to the national grid.',
  GSU: 'Steps the voltage up from 26 kV to 500 kV, so the power travels far with little loss.',
  LUBE: 'Oil system that keeps the shaft bearings slippery, so metal never touches metal.',
  VACP: 'Pumps that remove air leaking into the condenser, to keep the vacuum strong.',
  STAT: 'Cooling water that runs inside the generator copper bars so they do not overheat.'
};
const F15 = {
  loadrej: 'The plant suddenly gets unplugged from the grid. The turbine must slow down fast without the reactor overheating.',
  loop: 'Total blackout: no power from the grid and no backup diesel. The passive safety systems must keep the fuel cool with gravity alone.',
  ttrip: 'The turbine suddenly stops. The reactor has to cope with steam that has nowhere to go.',
  gov: 'The steam tap jams. Power will not follow what you ask for.',
  lube: 'The oil filter slowly clogs. Swap to the clean filter before the bearings run hot.',
  vac: 'Air leaks into the condenser and the vacuum weakens. Output falls; start the spare vacuum pump.',
  stator: 'The generator cooling water gets blocked. Swap the strainer before it overheats.',
  fwp: 'One feedwater pump trips. The others must make up the flow.',
  lofw: 'All the pumps that refill the boilers stop. The boilers start to run dry.',
  mslb: 'A big steam pipe bursts. The plant cools down too fast and the steam must be isolated.',
  sgtr: 'A tube inside a boiler breaks, so slightly radioactive reactor water leaks into the steam side.',
  rcp: 'One of the four coolant pumps stops. Flow drops and the reactor must react.',
  sbloca: 'A small hole the size of a 2-inch pipe in the reactor loop. Water leaks out slowly.',
  mbloca: 'A medium hole, 10 inches. Water leaks out faster and the safety tanks start.',
  lbloca: 'The worst break: a main pipe snaps in two. All the passive systems must work.',
  prhr: 'The passive radiator turns on by mistake and cools the reactor when it should not.',
  ads: 'A release valve opens by mistake and pressure drops.',
  rodw: 'The rods start pulling out on their own, like a gas pedal stuck down.',
  atws: 'The emergency stop does not work. You must find another way to shut down.',
  ptfail: 'One pressure sensor breaks and reads zero. The other three must stop a false trip.'
};
/* what this model does, measured from full power with nobody touching the controls */
const FR = {
  loadrej: 'Output drops to house load, about 83 MW. The reactor does not trip. You can close the tie and go back to power.',
  loop: 'The reactor trips at once, and the PRHR heat exchanger starts and cools the core without pumps.',
  ttrip: 'Output goes to zero but the reactor keeps running, sending its steam through the bypass.',
  gov: 'Nothing trips. The output simply stops following the load target.',
  lube: 'You have about 7 minutes before the turbine trips on low bearing oil pressure.',
  vac: 'You have about 4 minutes before the turbine trips on low vacuum. The reactor then trips on high pressure.',
  stator: 'You have about 2 minutes before the turbine trips on hot stator water.',
  fwp: 'You have about 4 minutes before the reactor trips on low steam generator water.',
  lofw: 'The reactor trips in about 40 seconds. Safeguards and the PRHR heat exchanger start.',
  mslb: 'The reactor trips in about 20 seconds on containment pressure. All safeguards start.',
  sgtr: 'The reactor trips after about 4 minutes, then safeguards start.',
  rcp: 'The reactor trips on low flow about 10 seconds later. The other three pumps keep running.',
  sbloca: 'The reactor trips in about a minute. The full passive sequence follows, ending with gravity water from the IRWST.',
  mbloca: 'The reactor trips in about 4 seconds. All four ADS stages open and gravity water keeps the core covered.',
  lbloca: 'The reactor trips in about 2 seconds. The accumulators, makeup tanks and IRWST follow.',
  prhr: 'The reactor trips within a second, because the PRHR valve is not allowed to be open at power.',
  ads: 'The reactor trips in about 13 seconds. The full depressurization sequence follows.',
  rodw: 'At full power almost nothing happens, because the rods are already nearly out. Try it at 50% load or during start-up.',
  atws: 'Nothing happens until something asks for a trip. Then the rods stay out and you must shut down another way.',
  ptfail: 'Nothing trips. One bad reading out of four is outvoted, which is the point of the exercise.'
};
const PF15 = {
  NIH: 'Too much power. If the reactor goes over 118%, stop it.', NIL: 'Extra tight power limit during start-up, 35%.', OTDT: 'The water is too close to boiling at the fuel. Stop before the fuel gets too hot.',
  PPH: 'Pressure too high.', PPL: 'Pressure too low, which could mean a leak.', PPS: 'Pressure very low. Start the backup water.',
  FLO: 'Not enough water flowing past the fuel.', RCS: 'The coolant pumps are slowing down.', LVH: 'The pressurizer is nearly full of water.',
  LVL: 'The pressurizer is almost empty. Start the gravity tanks.', SGL: 'The boilers are running low on water.', SGW: 'The boilers are nearly dry. Start the passive radiator.',
  SGH: 'The boilers are overfilled. Water could reach the turbine.', SLP: 'Steam pressure low, which could mean a burst steam pipe.', TCL: 'The returning water is too cold, the plant is cooling too fast.', CTP: 'Pressure inside the dome is rising, a sign of a big leak.'
};
const ACT = { RT: 'reactor trip', S: 'safeguards actuation', CMT: 'core makeup tank actuation', PRHR: 'PRHR actuation', RTT: 'reactor and turbine trip' };
const CAT15 = {
  'Normal operation': 'Everyday driving: change power, start up, connect to the grid. No emergencies, just doing it right and smoothly.',
  Transients: 'Something suddenly changes, like a pump stopping or the grid dropping out. Your job is to keep the plant steady.',
  Accidents: 'Something serious breaks. You learn what the automatic and passive safety systems do, and what you must still do yourself.',
  'Field work': 'A machine on the turbine floor needs a person. Send the right engineer to the right place in time.',
  'Site hazards': 'Nature attacks: earthquake, tsunami, typhoon, fire. Protect the plant before the hit.'
};
const JOB15 = {
  round: 'Walk to the bearings and read the temperature and vibration gauges.', thermal: 'Use a heat camera to look for hot spots on the generator.', loto: 'Lock a pump switch and hang a tag so nobody starts it while someone works on it.',
  spill: 'Clean up an oil spill before someone slips or it catches fire.', rad: 'Measure radiation around the area with a survey meter.', ppe: 'Put on the helmet, fire coat and breathing set.',
  drill: 'Practise with a fire extinguisher: pull, aim, squeeze, sweep.', talk: 'A short safety meeting before work starts.', coffee: 'A break. Tired people make mistakes, so rest matters.', badge: 'Check if the visitor is allowed to be here.'
};
const ST15 = {
  lube: 'Swap to the clean oil filter.', vac: 'Start or stop the spare vacuum pump.', stator: 'Swap to the clean water strainer.', fwp: 'Reset a tripped feedwater pump.', brg: 'Read the bearing gauges.',
  swg: 'Check the generator breaker.', msr: 'Check the separator drains.', gsu: 'Look over the big transformer outside.', trip: 'The emergency handle on the turbine itself. Pull it and the turbine stops.'
};

/* faceplate commands, in the order the buttons appear */
const MS = n => [['Closes main steam isolation valve ' + n + ', so steam generator ' + n + ' stops feeding the turbine. Used to isolate a steam line break or a leaking generator.', 'Shuts the big steam tap from boiler ' + n + '.'], ['Opens main steam isolation valve ' + n + ' and reconnects this steam generator.', 'Opens the big steam tap from boiler ' + n + ' again.'], ['Opens or closes the relief valve, which vents steam from this generator to the air. It cools the plant when the condenser is not available.', 'Lets steam out to the sky, like the whistle on a kettle.']];
const AS = ['Starts the automatic synchroniser. It matches speed and voltage, then closes the generator breaker at the right moment.', 'The computer does the tricky timing for you.'];
const CM = {
  PZR: [['Heaters and spray hold the pressure by themselves.', 'The computer keeps the pressure right.'], ['Switches to manual with the heaters fully on. Pressure rises. Go back to Auto before it reaches the trip point.', 'Boils a little water in the tank, so the pressure goes up.'], ['Switches to manual with 30% spray. Cool water condenses the steam bubble and pressure falls.', 'Sprays cool water into the steam, so the pressure goes down.']],
  SG1: MS(1), SG2: MS(2),
  CVS: [I['bo:borate'].slice(1), I['bo:dilute'].slice(1), I['bo:off'].slice(1)],
  CMT: [['Opens the core makeup tanks by hand. Borated water flows into the core and the reactor trips.', 'Pours the backup water in. The reactor stops too.']],
  PRHR: [['Opens the PRHR heat exchanger by hand. It cools the coolant by natural circulation. At power, this trips the reactor.', 'Turns on the radiator in the pool. It needs no pump.'], ['Closes the PRHR heat exchanger. Not allowed while a safeguards signal is present.', 'Turns the radiator off again.']],
  PCS: [['Starts the water flow over the steel containment from the roof tank.', 'Pours water over the dome to cool it.']],
  MSS: [I['v@dmM:tavg'].slice(1), I['v@dmM:pressure'].slice(1), ['Switches to pressure mode and lowers the steam pressure setpoint by 0.5 MPa. The whole plant cools down a step.', 'Lets out more steam, so everything cools a bit.'], ['Switches to pressure mode and sets it back to 7.58 MPa, the no-load value.', 'Puts the steam pressure back to normal.']],
  FWP: [I['v@fwM:auto'].slice(1), ['Stops feedwater to both steam generators. Their levels fall and the reactor will trip.', 'Turns off the water to both boilers. They will start to run dry.'], ['Stops feedwater to steam generator 1 and leaves a small flow to generator 2. Used when generator 1 is broken or leaking.', 'Turns off the water to boiler 1 only.']],
  B52G: [I['#gC'].slice(1), I['#gO'].slice(1), AS], B52U: [I['#uC'].slice(1), I['#uO'].slice(1), AS]
};
const faceEq = c => { const f = c.closest('.face'), t = f && $('header span', f), k = t && Object.keys(EQ).find(q => EQ[q].tag === t.textContent); return k || null; };

/* find the explanation for an element */
function entry(el, deep) {
  if (!el || !el.closest) return null;
  if (el.closest('#infoPop')) return null;
  const c = el.closest('button,select,input,textarea,[data-eq],[data-face],[data-c],[data-r],.lb3,.card,canvas,#clock');
  const ds = c ? c.dataset : {};
  let e = null;
  if (c) {
    if (c.dataset.info && I[c.dataset.info]) e = I[c.dataset.info];
    if (!e && c.id && I['#' + c.id]) e = I['#' + c.id];
    if (!e && c.tagName === 'CANVAS') e = I.canvas;
    if (!e && ds.v !== undefined) { let p = c.parentElement; while (p && !p.id) p = p.parentElement; e = p && I['v@' + p.id + ':' + ds.v]; if (!e && p && (p.id === 'rm3' || p.id === 'rmR')) e = ds.v === 'auto' ? ['Rods auto', 'Rods move by themselves to keep average coolant temperature on its program (Tref).', 'Autopilot for the brakes. The computer keeps the temperature right.'] : ['Rods manual', 'Rods move only when you press Withdraw or Insert. You keep Tavg on program yourself.', 'You drive the brakes yourself.']; }
    for (const k of ['tab', 'foc', 'cut', 'o', 'go', 'rod', 'bo', 'tr', 'q', 'hz', 'hl', 'ic', 'face', 'face2', 'sh', 'xa', 'wa', 'k']) if (!e && ds[k] !== undefined) e = I[k + ':' + ds[k]];
    if (!e && ds.g !== undefined) e = I['g:' + ds.g] || (/^c\d/.test(ds.g) && I['g:c']);
    if (!e && ds.x0 !== undefined) e = I['x0:'];
    if (!e && (ds.x === 'trip' || ds.x === 'end')) e = I['x:' + ds.x];
    if (!e && ds.pu !== undefined) e = I.pu;
    if (!e && ds.cm !== undefined) { const k = faceEq(c), q = (k && CM[k] && CM[k][+ds.cm]) || I.cm.slice(1); e = [(c.textContent.trim() || 'Command') + (k ? ', ' + EQ[k].name.toLowerCase() : ''), q[0], q[1]]; }
    if (!e && c.classList.contains('lb3') && window.SIM && SIM.v3) { const l = SIM.v3.labels.find(q => q.e === c), q = l && EQ[l.eq]; if (q) e = [q.name, (q.d || '') + ' Click to open its faceplate with live values.', EQ15[l.eq] || 'A main piece of plant equipment.']; }
    if (!e && ds.eq && EQ[ds.eq]) { const q = EQ[ds.eq]; e = [q.name + (q.tag ? ' · ' + q.tag : ''), (q.d || '') + ' Tap to open its faceplate with live values and commands.', EQ15[ds.eq] || 'A main piece of plant equipment.']; }
    if (!e && ds.f && FAULTS[ds.f]) e = ['Scenario: ' + FAULTS[ds.f].name, `Starts the "${FAULTS[ds.f].name}" fault (${FAULTS[ds.f].grp.toLowerCase()}). ${FAULTS[ds.f].once ? 'It happens once.' : 'It stays until you clear it.'}`, F15[ds.f] || 'Breaks something on purpose so you can practise.', FR[ds.f]];
    if (!e && ds.ch) { const [k, d] = ds.ch.split('.'), f = PF[k]; if (f) e = [`${f.name}, division ${'ABCD'[+d]}`, `${f.tag}: causes ${ACT[f.act] || f.act} when the value goes ${f.dir > 0 ? 'above' : 'below'} ${f.sp} ${f.unit} in 2 of the 4 divisions. Tap a division to bypass it, as for maintenance; a bypassed division counts as not tripped.`, (PF15[k] || '') + ' Each of the four divisions is one judge. Bypassing one is like sending a judge on a break.']; }
    if (!e && ds.x && /^E\d\d$/.test(ds.x)) { const x = (D.EX || []).find(q => q.id === ds.x); if (x) e = [x.name, `${x.id}, ${x.cat}. ${x.steps.length} scored steps from the "${x.ic}" start, time limit ${Math.round(x.lim / 60)} plant minutes. Steps: ${x.steps.map((s, i) => (i + 1) + '. ' + s[0]).join(' ')}`, CAT15[x.cat] || 'A practice mission.']; }
    if (!e && ds.job) { const j = (window.JOBS || []).find(q => q.id === ds.job); e = [j ? j.n : 'Job', 'Sends the selected engineer to do this job in the 3D plant. They walk there, do it, and report back.', JOB15[ds.job] || 'A job for the engineer.']; }
    if (!e && ds.st) { const s = (window.STATIONS || {})[ds.st]; e = [s ? s.name : 'Field station', `Sends the selected engineer to this station${s && s.order ? ' to ' + s.order.toLowerCase() : ''}.`, ST15[ds.st] || 'Send someone here.']; }
    if (!e && ds.cw !== undefined) { const w = (window.SHIFT || [])[+ds.cw]; if (w) e = [w.name, `${w.role}${w.pay ? ', ₱' + w.pay.toLocaleString() + ' a month in the game' : ''}. Selects this person: the camera can follow them, and Take control, Rounds and the field stations act on them.`, w.spy ? 'She says she is a visitor but keeps asking for passwords. Send someone to check her badge.' : 'Pick this person to play as them in the 3D plant.']; }
    if (!e && ds.gd !== undefined) { const w = (window.GUARDS || [])[+ds.gd]; if (w) e = [w.name + ', security guard', `Patrols the ${w.post.toLowerCase()} with this weapon: ${w.arm}. Tap to fly to him, follow him and hear his report. The guards defend the front apron in the raid scene, shelter from a tsunami or typhoon, and take cover in an earthquake or blast drill.`, 'He keeps strangers away from the plant, like a goalkeeper for the whole site.']; }
    if (!e && c.classList.contains('lb3')) { const t = c.textContent.replace(/[\d.,]+\s*(%|MPa|°C|MW|MVA|kPa.*|rpm|mm\/s|kg\/s|kPag)?$/, '').trim(); e = [t, 'A label on the 3D plant. Tap it to fly to the equipment and open its faceplate.', 'A name tag. Tap it to go there.']; }
    if (!e && c.classList.contains('card') && ds.eq) e = null;
    if (!e && c.classList.contains('ex')) e = null;
  }
  if (!e && deep !== false) { const h = sectionHead(el); if (h) e = I['H:' + h]; }
  if (!e && deep !== false) { const t = $('.tabs .on'); if (t && t.dataset.tab) e = I['tab:' + t.dataset.tab]; }
  return e;
}
function sectionHead(el) {
  let s = el.closest('.sec,section,.pan,aside');
  while (s) { const h = $(':scope > h2, :scope > h3, :scope > header h2, :scope > .hd h2', s) || $('h2,h3', s); if (h) { const t = headText(h); if (I['H:' + t]) return t; } s = s.parentElement && s.parentElement.closest('.sec,section,.pan,aside'); }
  return null;
}
const headText = h => { const c = h.cloneNode(true); $$('.ib,small,span', c).forEach(x => x.remove()); return c.textContent.trim(); };

/* popup */
let on = false, pop = null, last = null;
function show(e, anchor) {
  if (!e) return; hide(); unhover();
  pop = document.createElement('div'); pop.id = 'infoPop'; pop.className = 'ipop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', e[0]);
  pop.innerHTML = `<div class="ih"><b>${esc(e[0])}</b><button type="button" class="ix" aria-label="Close">✕</button></div><div class="ib2"><p class="it"><span>What it does</span>${esc(e[1])}</p><p class="ie"><span>Explain like I'm 15</span>${esc(e[2])}</p>${e[3] ? `<p class="iw"><span>What happens here</span>${esc(e[3])}</p>` : ''}</div>${on ? '<div class="if"><small>Info mode is on. Tap another control, or</small><button type="button" class="pri id">Done</button></div>' : ''}`;
  document.body.appendChild(pop);
  $('.ix', pop).onclick = hide; const d = $('.id', pop); if (d) d.onclick = () => mode(false);
  place(anchor); last = anchor; document.body.classList.add('ipopOn');
}
function place(a) {
  if (!pop) return; const W = innerWidth, H = innerHeight;
  if (W <= 720 || !a || !a.getBoundingClientRect) { pop.classList.add('sheet'); return; }
  pop.classList.remove('sheet'); const r = a.getBoundingClientRect(), p = pop.getBoundingClientRect();
  let x = Math.min(Math.max(8, r.left + r.width / 2 - p.width / 2), W - p.width - 8), y = r.bottom + 8;
  if (y + p.height > H - 8) y = r.top - p.height - 8; if (y < 8) y = Math.max(8, H - p.height - 8);
  pop.style.left = x + 'px'; pop.style.top = y + 'px';
}
/* one-minute tour for first-time visitors */
const phone = () => innerWidth <= 720;
const TOUR = [
  ['3d', 'canvas', 'Welcome to the plant', 'This is a working model of an AP1000 unit. Drag to look around, scroll or pinch to zoom, and tap a machine or a person.', 'The dome on the left makes heat. The long hall turns heat into electricity. The tall wires carry it to your home.'],
  ['3d', '.card', 'The vital signs', 'Coolant temperature, pressure and water levels, live. On a computer, more readings are listed at the left.', 'Like the heart rate and temperature on a hospital monitor. Steady numbers mean a healthy plant.'],
  ['3d', '#l3LR', 'Change the power', 'Set the MW you want. The turbine moves first and the control rods follow.', 'This is the gas pedal. Drag it to 900 and watch the numbers follow.', '1'],
  ['3d', '#mTrip', 'The emergency stop', 'Drops every control rod and stops the chain reaction. Safe to try: Reset loads a fresh plant.', 'The big red button. Press it later and see what happens. You cannot break anything here.', '0'],
  ['hazard', '[data-hz="ts"]', 'Try a disaster', 'Earthquake, tsunami, typhoon and fire drills. The tsunami reaches the plant about 30 seconds after you press Start.', 'Send in a tsunami and see how the plant protects itself.'],
  ['training', '[data-x="E01"]', 'Earn a score', 'There are 22 exercises, from a gentle load change to a station blackout. Each one is scored.', 'Missions. Start with the first one, it is the easiest.'],
  ['3d', '#bInfo', 'Lost? Use Info', 'On a computer, rest your mouse on any button to see what it does. On a phone, press Info, then tap any control.', 'Your cheat sheet. Any time you wonder "what does this do?", tap here.']];
let ti = -1, lit = null;
function tour(i) {
  if (lit) lit.classList.remove('ilit'); lit = null;
  if (i < 0 || i >= TOUR.length) { ti = -1; hide(); const x = $('#shX'); if (phone() && x && x.offsetWidth) x.click(); if (window.SIM) SIM.go('3d'); return; }
  if (on) mode(false); hide(); const s = TOUR[i]; ti = i; const x = $('#shX'); if (phone() && x && x.offsetWidth) x.click();
  SIM.go(s[0]); if (!i && SIM.v3) { if (SIM.nar) SIM.nar.idle = -40; SIM.v3.follow = false; SIM.v3.view('site'); } if (phone() && s[5]) { const b = $(`[data-sh="${s[5]}"]`); if (b && b.offsetWidth) b.click(); }
  setTimeout(() => {
    if (ti !== i) return; const el = $$(s[1]).find(e => e.offsetWidth) || null; if (el && el.tagName !== 'CANVAS') { { let q = el.parentElement; while (q && !(/auto|scroll/.test(getComputedStyle(q).overflowY) && q.scrollHeight > q.clientHeight + 4)) q = q.parentElement; if (q && q !== document.documentElement) { const a = el.getBoundingClientRect(), z = q.getBoundingClientRect(); q.scrollTop += a.top - z.top - (phone() ? 74 : z.height * 0.35); } } el.classList.add('ilit'); lit = el; }
    show([s[2], s[3], s[4]], el && el.tagName !== 'CANVAS' ? el : null); const f = document.createElement('div'); f.className = 'if'; f.innerHTML = `<small>${i + 1} of ${TOUR.length}</small><span class="row">${i ? '<button type="button" data-t="-1">Back</button>' : ''}<button type="button" class="pri" data-t="1">${i === TOUR.length - 1 ? 'Finish' : 'Next'}</button></span>`; pop.appendChild(f);
    $$('[data-t]', f).forEach(b => b.onclick = () => tour(i + +b.dataset.t)); $('.ix', pop).onclick = () => tour(-1); if (!phone() && !(el && el.tagName !== 'CANVAS')) { pop.classList.remove('sheet'); pop.style.left = Math.round((innerWidth - pop.offsetWidth) / 2) + 'px'; pop.style.top = Math.round(innerHeight * 0.3) + 'px'; } else place(el); if (el && pop.classList.contains('sheet') && el.getBoundingClientRect().bottom > innerHeight - pop.offsetHeight) pop.classList.add('atop'); $('.pri', f).focus({ preventScroll: true });
  }, 260);
}
function hide() { if (pop) { pop.remove(); pop = null; } document.body.classList.remove('ipopOn'); }

function mode(v) {
  const tip = $('#infoTip'); if (v && tip) tip.remove();
  unhover(); on = v; document.body.classList.toggle('infoOn', on); const b = $('#bInfo'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  let bar = $('#infoBar'); if (on && !bar) { bar = document.createElement('div'); bar.id = 'infoBar'; bar.className = 'ibar'; bar.innerHTML = '<span><b>Info mode</b> Tap any button, slider or panel to learn what it does. Only page, menu and panel buttons still open.</span><button type="button">Done</button>'; document.body.appendChild(bar); $('button', bar).onclick = () => mode(false); }
  if (!on) { if (bar) bar.remove(); hide(); }
  try { localStorage.setItem('ap_info_seen', '1'); } catch (_) {}
}

/* intercept everything while info mode is on */
const ours = t => t.closest && (t.closest('#infoTip') || t.closest('#bInfo') || t.closest('#infoBar') || t.closest('#infoPop'));
/* buttons that only open a page, panel or dialog still work in info mode, so you can reach the controls behind them */
const PASS = '.tabs button,#bMore,#bIC,#bHmi,#bGame,[data-sh],#shX,[data-go],#fX,[data-x0],#hX,#exitP,[data-wa="x"],[data-xa="close"],[data-xa="min"]', pass = t => t.closest && t.closest(PASS);
const block = ev => { if (!on || ours(ev.target) || pass(ev.target)) return; ev.preventDefault(); ev.stopPropagation(); };
document.addEventListener('touchstart', ev => { if (!on || ours(ev.target)) return; const t = ev.target.closest && ev.target.closest('select,input[type=range]'); if (!t) return; ev.preventDefault(); ev.stopPropagation(); show(entry(t), t); }, { capture: true, passive: false });
['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'input', 'change', 'wheel', 'keydown'].forEach(t => document.addEventListener(t, ev => { if (t === 'keydown') { if (on && ev.key === 'Escape') mode(false); return; } if (t === 'wheel' || t === 'pointerup' || t === 'mouseup') { if (on && !ours(ev.target) && !(ev.target.closest && ev.target.closest('.tabs,.scr,.more,main'))) block(ev); return; } block(ev); }, { capture: true, passive: false }));
document.addEventListener('click', ev => {
  const ib = ev.target.closest && ev.target.closest('.ib');
  if (ib) { ev.preventDefault(); ev.stopPropagation(); show(I[ib.dataset.info], ib); return; }
  if (!on || ours(ev.target)) return;
  const p = pass(ev.target); if (p) { const e = entry(p); setTimeout(() => show(e, p.isConnected ? p : null), 30); return; }
  ev.preventDefault(); ev.stopPropagation();
  const e = entry(ev.target); if (e) show(e, ev.target.closest('button,select,input,svg,canvas,section,.pan') || ev.target);
}, true);
document.addEventListener('pointerdown', ev => { if (!on && ti < 0 && pop && !ev.target.closest('#infoPop') && !ev.target.closest('.ib')) hide(); }, true);
addEventListener('resize', () => place(last));
addEventListener('keydown', ev => { if (ev.key === 'Escape' && !on && pop) { ti < 0 ? hide() : tour(-1); } });

/* hover: rest the mouse on a control and its explanation appears beside it. It never blocks a click. */
let tip = null, tipEl = null, next = null, tipT = 0, tipGone = 0, spent = null, px = 0, py = 0, moved = 0, tipsOn = true; try { tipsOn = localStorage.getItem('ap_hover') !== '0'; } catch (_) {}
const HOV = 'button,select,input,.lb3,.card,[data-eq],[data-face]', hov = t => { const c = t && t.closest && t.closest(HOV); return c && c.tagName !== 'CANVAS' && (c.id === 'bInfo' || !ours(c)) ? c : null; };
function unhover() { clearTimeout(tipT); next = null; if (tip) { tip.remove(); tip = null; tipGone = performance.now(); } tipEl = null; }
function hoverShow(c) {
  if (!c.isConnected || pop || on || ti >= 0) return; const e = entry(c, false); if (!e) return; const was = tip; if (was) was.remove();
  tip = document.createElement('div'); tip.id = 'hoverTip'; tip.className = 'ipop htip'; tip.setAttribute('role', 'tooltip'); const what = /^E\d\d$/.test(c.dataset.x || '') ? e[1].split(' Steps: ')[0] : e[1];
  tip.innerHTML = `<b class="ht">${esc(e[0])}</b><p>${esc(what)}</p><p class="ie"><span>Explain like I'm 15</span>${esc(e[2])}</p>${e[3] ? `<p class="iw"><span>What happens here</span>${esc(e[3])}</p>` : ''}`; document.body.appendChild(tip); tipEl = c; tip._t = e[0];
  const r = c.getBoundingClientRect(), W = innerWidth, H = innerHeight, w = tip.offsetWidth, h = tip.offsetHeight, side = c.closest('aside,.face'); let x, y;
  if (side) { const s = side.getBoundingClientRect(); x = s.left > W / 2 ? s.left - w - 8 : s.right + 8; y = r.top + r.height / 2 - h / 2; } else { x = r.left + r.width / 2 - w / 2; y = r.bottom + 9; if (y + h > H - 6) y = r.top - h - 9; if (y < 6) { y = H - h - 6; x = r.right + 10 + w < W ? r.right + 10 : r.left - w - 10; } }
  tip.style.left = Math.round(Math.min(Math.max(6, x), W - w - 6)) + 'px'; tip.style.top = Math.round(Math.min(Math.max(6, y), H - h - 6)) + 'px';
}
document.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; if (ev.clientX !== px || ev.clientY !== py) moved = performance.now(); px = ev.clientX; py = ev.clientY; if (!tip && !next) over(ev); }, true);
function over(ev) {
  if (ev.pointerType !== 'mouse' || !tipsOn || on || pop || ti >= 0) return; const c = hov(ev.target);
  if (!c) { spent = null; unhover(); return; } if (c === tipEl || c === spent) return; spent = null;
  const t = ev.target.closest('[title]'); if (t) { if (!t.getAttribute('aria-label') && !t.textContent.trim()) t.setAttribute('aria-label', t.title); t.removeAttribute('title'); } // our popup replaces the browser's own
  if (ev.buttons) return; const quick = tip || performance.now() - tipGone < 300; clearTimeout(tipT); if (tip) { const e = entry(c, false); if (e && e[0] === tip._t) { tipEl = c; return; } }
  next = c; tipT = setTimeout(() => { next = null; if (performance.now() - moved < 1500 && hov(document.elementFromPoint(px, py)) === c) hoverShow(c); else unhover(); }, quick ? 90 : 380);
}
document.addEventListener('pointerover', over, true);
document.addEventListener('pointerdown', ev => { spent = hov(ev.target); unhover(); }, true);
for (const t of ['wheel', 'keydown', 'scroll']) document.addEventListener(t, () => { if (tip) unhover(); else { clearTimeout(tipT); next = null; } }, { capture: true, passive: true });
document.documentElement.addEventListener('pointerleave', unhover); addEventListener('blur', unhover);
setInterval(() => { if (!tip || next) return; const c = hov(document.elementFromPoint(px, py)), e = c && (c === tipEl || entry(c, false)); if (!c || (c !== tipEl && e[0] !== tip._t)) unhover(); else tipEl = c; }, 300); // panels redraw themselves
function tips(v) { tipsOn = v; if (!v) unhover(); try { localStorage.setItem('ap_hover', v ? '1' : '0'); } catch (_) {} }

/* (i) marks beside headings */
function marks() {
  for (const h of $$('main h2, main h3, .side h2, .side h3, #dock h2, #dock h3')) {
    if (h.querySelector('.ib')) continue; const t = headText(h); if (!I['H:' + t]) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.dataset.info = 'H:' + t; b.setAttribute('aria-label', 'About ' + t); b.textContent = 'i'; h.appendChild(b);
  }
}
let q = 0; const mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; marks(); }); });

function init() {
  const top = $('header.top'), run = $('#bRun'); if (!top || !run || $('#bInfo')) return;
  const b = document.createElement('button'); b.id = 'bInfo'; b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Info mode: explain buttons'); b.innerHTML = '<i>i</i><span>Info</span>';
  b.onclick = ev => { ev.stopPropagation(); mode(!on); if (on) { show(I['#bInfo'], b); const f = $('.if', pop), g = document.createElement('button'); g.type = 'button'; g.textContent = 'Take the tour'; g.onclick = () => tour(0); f.replaceChild(g, $('small', f)); if (matchMedia('(hover:hover)').matches) { const h = document.createElement('button'), l = () => { h.textContent = 'Hover popups: ' + (tipsOn ? 'on' : 'off'); h.setAttribute('aria-pressed', tipsOn); }; h.type = 'button'; l(); h.onclick = () => { tips(!tipsOn); l(); }; g.after(h); } } };
  run.parentNode.insertBefore(b, run);
  marks(); mo.observe(document.body, { childList: true, subtree: true });
  /* on the plant page the opening scene comes first, and the hint after it */
  setTimeout(() => { if (!($('#stage canvas') && /^#?(3d)?$/.test(location.hash))) hint(); }, 2500);
}
function hint() {
  const b = $('#bInfo'); let seen = false; try { seen = localStorage.getItem('ap_info_seen'); } catch (_) {}
  if (seen || !b) return; (() => { if (on || ti >= 0 || $('#infoTip')) return; const t = document.createElement('div'); t.id = 'infoTip'; t.className = 'itip'; t.innerHTML = `<b>New here?</b> Take the one-minute tour, or ${matchMedia('(hover:hover)').matches ? 'rest your mouse on any button' : 'tap Info and then any button'} to learn what it does.<button type="button" class="go">Start tour</button><button type="button" class="no" aria-label="Dismiss">✕</button>`; document.body.appendChild(t); const r = b.getBoundingClientRect(); t.style.top = (r.bottom + 8) + 'px'; t.style.left = Math.max(8, Math.min(r.left + r.width / 2 - 140, innerWidth - 288)) + 'px'; const x = () => { t.remove(); try { localStorage.setItem('ap_info_seen', '1'); } catch (_) {} }; $('.no', t).onclick = x; $('.go', t).onclick = () => { x(); tour(0); }; b.addEventListener('click', x, { once: true }); setTimeout(() => t.isConnected && t.remove(), 20000); })();
}
window.INFO = { hint, get touring() { return ti >= 0; }, entries: I, entry, show, mode, tour, tips, get on() { return on; } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
