/// <reference lib="webworker" />
import { precacheAndRoute } from "workbox-precaching";
import { clientsClaim } from "workbox-core";
//eHEDPe9qhF3xJIAS-2Cwbz FID installazione su iPad

declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener("push", (event)=>{
	let payload: any = {};
	try {
		payload = event.data?.json()??{};
	} catch {
		payload = {title: "Dispensa", body: event.data?.text()??""};
	}

	const n = payload.notification ?? payload.data ?? payload; 
	event.waitUntil(
		self.registration.showNotification(n.title ?? "Dispensa", {
			body: n.body?? "", 
			icon: "/assets/react.svg",
		})
	); 
}); 

self.addEventListener("notificationclick", (event)=>{
	event.notification.close();
	event.waitUntil(self.clients.openWindow("/"));
});