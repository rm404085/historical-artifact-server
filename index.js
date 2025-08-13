const express = require('express');
const cors = require('cors');
require('dotenv').config()
const app = express();
const port = process.env.PORT || 3000;
const { MongoClient, ServerApiVersion, ObjectId, MongoClientBulkWriteError } = require('mongodb');

app.use(cors());
app.use(express.json());






const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.xek05.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
    // historical facts data
    const historicalFacts = client.db("DB_historical").collection("historicals")
    const applicationCollection = client.db("DB_historical").collection('application')

    // historical artifacts relates

    app.get('/historicals', async (req, res)=> {
      const email = req.query.email;
      let query = {};
      if(email ){
        query = { email: email}
      }

        const result = await historicalFacts.find(query).toArray();
        res.send(result);
    })
    app.get('/historicals/search', async (req, res) => {
      const { query } = req.query;
    
      try {
        // Use case-insensitive search on artifactName
        const result = await historicalFacts
          .find({ name: { $regex: query, $options: 'i' } })
          .toArray();
        res.send(result);
      } catch (error) {
        console.error('Error during search:', error);
        res.status(500).send({ message: 'Failed to search artifacts.' });
      }
    });

    app.get('/historicals/:id', async(req, res)=> {
      const id = req.params.id;
      const result = await historicalFacts.findOne({_id: new ObjectId(id)});
      res.send(result);
    })

    app.post('/historicals', async(req, res) => {
      const historicalFact = req.body;
      const result = await historicalFacts.insertOne(historicalFact);
      res.send(result);
    })

    // post method application
    app.patch("/history-application/:id", async (req, res) => {
      const { id } = req.params;
      const updateData = req.body;
    
      try {
        const result = await historicalFacts.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateData }
        );
    
        if (result.modifiedCount > 0) {
          res.send({ message: "Artifact updated successfully.", modifiedCount: result.modifiedCount });
        } else {
          res.status(404).send({ message: "Artifact not found or no changes made." });
        }
      } catch (error) {
        console.error("Error updating artifact:", error);
        res.status(500).send({ message: "Failed to update artifact." });
      }
    });
    
    

    app.get('/history-apply', async (req, res) => {
      const email = req.query.email;
      const query = { artifact_email: email };
      const result = await applicationCollection.find(query).toArray();
    
      for (const artifact of result) {
        if (artifact.artifactId && ObjectId.isValid(artifact.artifactId)) {
          const query1 = { _id: new ObjectId(artifact.artifactId) };
          const historicalFact = await historicalFacts.findOne(query1);
      
          if (historicalFact) {
            artifact.name = historicalFact.name;
            artifact.origin = historicalFact.origin;
            artifact.description = historicalFact.description;
          }
        } else {
          console.warn(`Invalid or missing artifactId: ${artifact.artifactId}`);
        }
      }
      
    
      res.send(result); // Send the enriched `result` to the client
    });
    
    app.get('/history-application/historicals/:artifactId', async(req, res) => {
      const id = req.params.artifactId;
      const query = { 
        artifactId : id};
      const result = await applicationCollection.find(query).toArray();
      res.send(result);
    })
    app.patch('/history-application/:id', async (req, res) => {
      const { id } = req.params; // Get the artifact ID from the URL
      const updates = req.body;  // Get the updates from the request body
    
      try {
        // Update the document with the given ID
        const result = await applicationCollection.updateOne(
          { _id: new ObjectId(id) }, // Ensure the ID is converted to ObjectId
          { $set: updates }
        );
    
        if (result.matchedCount === 0) {
          // No document found with the given ID
          return res.status(404).send({ success: false, message: 'Artifact not found.' });
        }
    
        res.send({ success: true, message: 'Artifact updated successfully.' });
      } catch (error) {
        console.error('Error updating artifact:', error);
        res.status(500).send({ success: false, message: 'Failed to update artifact.' });
      }
    });
    
    app.get('/history-application', async (req, res) => {
      try {
        // Fetch all applications from the collection
        const applications = await applicationCollection.find().toArray();
        
        // Respond with the applications
        res.status(200).send({ success: true, applications });
      } catch (error) {
        // Handle errors during the retrieval
        console.error('Error fetching applications:', error);
        res.status(500).send({ success: false, message: 'Failed to fetch applications.' });
      }
    });
    

    app.post('/history-application', async (req, res) => {
      const application = req.body;
    
      try {
        // Insert the new application into the collection
        const result = await applicationCollection.insertOne(application);
    
        // Respond with the inserted document's ID and success message
        res.status(201).send({ success: true, insertedId: result.insertedId });
      } catch (error) {
        // Handle errors during the insertion
        console.error('Error inserting application:', error);
        res.status(500).send({ success: false, message: 'Failed to add application.' });
      }
    });

    app.delete('/history-application/:id', async(req, res) => {
      const id = req.params.id;
      const result = await applicationCollection.deleteOne({_id: new ObjectId(id)});
      res.send(result);
    })
    






  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
 run().catch(console.dir);


app.get('/', (req, res) => {
    res.send("welcome to the historical server");
})

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
})